// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { describe, expect, it, vi } from "vitest";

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
