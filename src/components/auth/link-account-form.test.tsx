// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { beforeEach, describe, expect, it, vi } from "vitest";

import en from "../../../messages/en.json";

const calls = vi.hoisted(() => ({ auth: [] as unknown[] }));

vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: () => {}, refresh: () => {} }) }));
vi.mock("@/lib/auth-client", () => ({
  authRequest: async (...args: unknown[]) => {
    calls.auth.push(args);
    return { redirect: "/dashboard" };
  },
}));

import { LinkAccountForm } from "./link-account-form";

function renderForm() {
  return render(
    <NextIntlClientProvider locale="en" messages={en} timeZone="UTC">
      <LinkAccountForm provider="github" email="deniz@kule.test" methods={["password", "email_code"]} />
    </NextIntlClientProvider>,
  );
}

describe("LinkAccountForm", () => {
  beforeEach(() => {
    calls.auth = [];
  });

  it("keeps the confirm button usable and asks for the password instead of sending an empty one", () => {
    renderForm();
    const submit = screen.getByRole("button", { name: "Confirm and connect GitHub" });

    expect(submit).toBeEnabled();
    fireEvent.click(submit);

    expect(screen.getByRole("alert")).toHaveTextContent(en.auth.validation.passwordRequired);
    expect(calls.auth).toHaveLength(0);
  });
});
