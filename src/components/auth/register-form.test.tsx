// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { describe, expect, it, vi } from "vitest";

import en from "../../../messages/en.json";
import { RegisterForm } from "./register-form";

vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: () => {}, refresh: () => {} }) }));
vi.mock("@/lib/auth-client", () => ({ authRequest: vi.fn() }));

function renderForm(props: { agreement?: boolean } = {}) {
  return render(
    <NextIntlClientProvider locale="en" messages={en}>
      <RegisterForm {...props} />
    </NextIntlClientProvider>,
  );
}

describe("RegisterForm agreement", () => {
  it("asks to accept Kule's terms on the hosted service", () => {
    renderForm();
    expect(screen.getByRole("link", { name: /terms/i })).toHaveAttribute("href", "/terms");
  });

  it("leaves Kule's terms out on a self-hosted instance", () => {
    renderForm({ agreement: false });
    expect(screen.queryByRole("link", { name: /terms/i })).not.toBeInTheDocument();
  });
});
