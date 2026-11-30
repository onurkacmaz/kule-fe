// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NextIntlClientProvider } from "next-intl";
import { describe, expect, it, vi } from "vitest";

import messages from "../../../messages/en.json";
import { SubscribeForm } from "./subscribe-form";

// The channel select (Radix) uses pointer capture and scrolling, which jsdom lacks.
HTMLElement.prototype.hasPointerCapture = vi.fn(() => false);
HTMLElement.prototype.setPointerCapture = vi.fn();
HTMLElement.prototype.releasePointerCapture = vi.fn();
HTMLElement.prototype.scrollIntoView = vi.fn();

function renderForm() {
  return render(
    <NextIntlClientProvider locale="en" messages={messages}>
      <SubscribeForm slug="acme" privacyHref="https://kule.watch/privacy" />
    </NextIntlClientProvider>,
  );
}

describe("SubscribeForm", () => {
  it("says what an e-mail address is used for, linking the app's privacy policy", () => {
    renderForm();

    expect(screen.getByText(/used only to send this page's updates/)).toBeInTheDocument();
    const link = screen.getByRole("link", { name: "Privacy Policy" });
    expect(link).toHaveAttribute("href", "https://kule.watch/privacy");
    expect(link).toHaveAttribute("target", "_blank");
  });

  it("leaves the note out for a webhook subscription", async () => {
    renderForm();

    await userEvent.click(screen.getByRole("combobox", { name: "Channel" }));
    await userEvent.click(await screen.findByRole("option", { name: "Slack" }));

    expect(screen.queryByText(/used only to send this page's updates/)).not.toBeInTheDocument();
  });
});
