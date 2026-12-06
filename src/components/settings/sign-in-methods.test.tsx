// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { beforeEach, describe, expect, it, vi } from "vitest";

import en from "../../../messages/en.json";
import { ConfirmIdentityContext } from "@/hooks/use-confirmed-mutation";
import type { SignInMethods } from "@/lib/api/types";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: () => {}, refresh: () => {} }),
  usePathname: () => "/settings/security",
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock("@/components/app/session-provider", () => ({
  useSession: () => ({ user: { email_verified_at: "2026-12-01T00:00:00Z" } }),
}));

const backend = vi.hoisted(() => ({ calls: [] as string[], optionsAnswers: [] as ("locked" | "ok")[] }));
const browser = vi.hoisted(() => ({ attempts: [] as unknown[], refuseFirst: false }));

vi.mock("@simplewebauthn/browser", async (original) => ({
  ...(await original<typeof import("@simplewebauthn/browser")>()),
  browserSupportsWebAuthn: () => true,
  startRegistration: async (args: unknown) => {
    browser.attempts.push(args);
    if (browser.refuseFirst && browser.attempts.length === 1) {
      throw Object.assign(new Error("not allowed"), { name: "NotAllowedError" });
    }
    return { id: "new-credential" };
  },
}));
vi.mock("@/lib/api/client", async () => {
  const { ApiError } = await import("@/lib/api/errors");
  return {
    api: async (path: string, init?: { method?: string }) => {
      backend.calls.push(`${init?.method ?? "GET"} ${path}`);
      if (path === "/auth/passkeys/registration-options") {
        if (backend.optionsAnswers.shift() === "locked")
          throw new ApiError(423, "Confirm", { data: { confirmation_required: true } });
        return { data: { challenge_id: "ch1", options: { challenge: "abc" } } };
      }
      return { data: {} };
    },
  };
});

import { PasswordCard } from "./security-settings";
import { SignInMethodsCard } from "./sign-in-methods";

function wrap(node: React.ReactNode) {
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <ConfirmIdentityContext.Provider value={async () => {}}>
        <NextIntlClientProvider locale="en" messages={en} timeZone="UTC">
          {node}
        </NextIntlClientProvider>
      </ConfirmIdentityContext.Provider>
    </QueryClientProvider>,
  );
}

function methods(overrides: Partial<SignInMethods> = {}): SignInMethods {
  return {
    has_password: false,
    email_verified: true,
    two_factor_enabled: false,
    passkeys: [],
    providers: [],
    available_providers: ["google", "github"],
    ...overrides,
  };
}

const google = { provider: "google" as const, email: "a@example.com", connected_at: "2026-12-01T00:00:00Z" };
const passkey = { id: "p1", name: "Chrome on macOS", created_at: "2026-12-01T00:00:00Z", last_used_at: null };

describe("SignInMethodsCard", () => {
  it("will not disconnect the only way in, and says why", () => {
    wrap(<SignInMethodsCard methods={methods({ providers: [google] })} />);

    expect(screen.getByRole("button", { name: "Disconnect" })).toBeDisabled();
    expect(screen.getByText(en.security.signInMethods.lastMethodNote)).toBeInTheDocument();
  });

  it("will not remove the only passkey", () => {
    wrap(<SignInMethodsCard methods={methods({ passkeys: [passkey] })} />);

    expect(screen.getByRole("button", { name: "Remove" })).toBeDisabled();
  });

  it("allows removing once there is a second way in", () => {
    wrap(<SignInMethodsCard methods={methods({ providers: [google], passkeys: [passkey] })} />);

    expect(screen.getByRole("button", { name: "Disconnect" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Remove" })).toBeEnabled();
    expect(screen.queryByText(en.security.signInMethods.lastMethodNote)).not.toBeInTheDocument();
  });

  it("does not warn a password-only account about removing something it cannot remove here", () => {
    wrap(<SignInMethodsCard methods={methods({ has_password: true })} />);

    expect(screen.queryByText(en.security.signInMethods.lastMethodNote)).not.toBeInTheDocument();
  });

  it("offers to connect a provider that is not connected", () => {
    wrap(<SignInMethodsCard methods={methods({ has_password: true })} />);

    expect(screen.getAllByRole("button", { name: "Connect" })).toHaveLength(2);
  });

  it("asks for a verified e-mail before connecting", () => {
    wrap(<SignInMethodsCard methods={methods({ has_password: true, email_verified: false })} />);

    for (const button of screen.getAllByRole("button", { name: "Connect" })) {
      expect(button).toBeDisabled();
    }
    expect(screen.getByText(en.security.signInMethods.verifyFirst)).toBeInTheDocument();
  });
});

describe("Adding a passkey right after confirming", () => {
  beforeEach(() => {
    backend.calls = [];
    backend.optionsAnswers = ["locked", "ok"];
    browser.attempts = [];
    browser.refuseFirst = true;
  });

  it("lets the next press finish with the same challenge when the browser wanted a fresh click", async () => {
    wrap(<SignInMethodsCard methods={methods({ has_password: true })} />);
    const add = () => screen.getByRole("button", { name: en.security.signInMethods.addPasskey });

    fireEvent.click(add());
    await waitFor(() => expect(browser.attempts).toHaveLength(1));
    await waitFor(() => expect(add()).toBeEnabled());

    fireEvent.click(add());

    await waitFor(() => expect(backend.calls).toContain("POST /auth/passkeys"));
    expect(browser.attempts).toHaveLength(2);
    expect(backend.calls.filter((call) => call.endsWith("/registration-options"))).toHaveLength(2);
  });
});

describe("Renaming a passkey", () => {
  it("opens a dialog with the current name instead of editing the row in place", () => {
    wrap(<SignInMethodsCard methods={methods({ has_password: true, passkeys: [passkey] })} />);

    fireEvent.click(screen.getByRole("button", { name: "Rename" }));

    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveTextContent(en.security.signInMethods.renameTitle);
    expect(screen.getByLabelText("Passkey name")).toHaveValue("Chrome on macOS");
    expect(screen.getByRole("button", { name: "Save" })).toBeInTheDocument();
  });

  it("asks for a name before saving an empty one", () => {
    wrap(<SignInMethodsCard methods={methods({ has_password: true, passkeys: [passkey] })} />);
    fireEvent.click(screen.getByRole("button", { name: "Rename" }));

    fireEvent.change(screen.getByLabelText("Passkey name"), { target: { value: "  " } });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    expect(screen.getByText(en.security.signInMethods.nameRequired)).toBeInTheDocument();
  });
});

describe("PasswordCard", () => {
  it("sets a first password without asking for a current one", () => {
    wrap(<PasswordCard hasPassword={false} />);

    expect(screen.getByText("Set a password")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Set password" })).toBeInTheDocument();
    expect(screen.queryByLabelText("Current password")).not.toBeInTheDocument();
  });

  it("asks for the current password when there is one", () => {
    wrap(<PasswordCard hasPassword />);

    expect(screen.getByLabelText("Current password")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Change password" })).toBeInTheDocument();
  });
});
