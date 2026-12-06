// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { beforeEach, describe, expect, it, vi } from "vitest";

import en from "../../../messages/en.json";

const support = vi.hoisted(() => ({ passkeys: true }));

vi.mock("@/lib/passkeys", () => ({
  passkeysSupported: () => support.passkeys,
  getPasskeyAssertion: async () => null,
  finishPasskeySignIn: async () => "/dashboard",
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: () => {}, refresh: () => {} }) }));

import { AlternativeSignIn } from "./alternative-sign-in";

function renderWith(props: Partial<React.ComponentProps<typeof AlternativeSignIn>> = {}) {
  return render(
    <NextIntlClientProvider locale="en" messages={en}>
      <AlternativeSignIn providers={["google", "github"]} {...props} />
    </NextIntlClientProvider>,
  );
}

beforeEach(() => {
  support.passkeys = true;
});

describe("AlternativeSignIn", () => {
  it("links each enabled provider to its sign-in route, keeping next", () => {
    renderWith({ next: "/invitations/abc" });

    expect(screen.getByRole("link", { name: "Continue with Google" })).toHaveAttribute(
      "href",
      "/api/auth/oauth/google?next=%2Finvitations%2Fabc",
    );
    expect(screen.getByRole("link", { name: "Continue with GitHub" })).toHaveAttribute(
      "href",
      "/api/auth/oauth/github?next=%2Finvitations%2Fabc",
    );
  });

  it("links without next when there is none", () => {
    renderWith();

    expect(screen.getByRole("link", { name: "Continue with GitHub" })).toHaveAttribute(
      "href",
      "/api/auth/oauth/github",
    );
  });

  it("shows no button for a provider that is off", () => {
    renderWith({ providers: ["github"] });

    expect(screen.queryByRole("link", { name: "Continue with Google" })).not.toBeInTheDocument();
  });

  it("offers a passkey when the browser supports one", () => {
    renderWith();

    expect(screen.getByRole("button", { name: "Sign in with a passkey" })).toBeInTheDocument();
  });

  it("hides the passkey button when the browser cannot use passkeys", () => {
    support.passkeys = false;
    renderWith();

    expect(screen.queryByRole("button", { name: "Sign in with a passkey" })).not.toBeInTheDocument();
  });

  it("can leave the passkey out, for sign-up", () => {
    renderWith({ passkey: false });

    expect(screen.queryByRole("button", { name: "Sign in with a passkey" })).not.toBeInTheDocument();
  });

  it("renders nothing with no providers and no passkey", () => {
    support.passkeys = false;
    const { container } = renderWith({ providers: [] });

    expect(container).toBeEmptyDOMElement();
  });
});
