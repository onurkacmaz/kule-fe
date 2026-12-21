// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { describe, expect, it, vi } from "vitest";

import messages from "../../../messages/en.json";
import { SettingsNav } from "./settings-nav";

const { session } = vi.hoisted(() => ({ session: { isAdmin: true, selfHosted: false } }));

vi.mock("next/navigation", () => ({ usePathname: () => "/settings" }));
vi.mock("@/components/app/session-provider", () => ({ useSession: () => session }));

function renderNav(selfHosted: boolean) {
  session.selfHosted = selfHosted;
  return render(
    <NextIntlClientProvider locale="en" messages={messages}>
      <SettingsNav />
    </NextIntlClientProvider>,
  );
}

describe("SettingsNav", () => {
  it("links to billing on the hosted service", () => {
    renderNav(false);
    expect(screen.getByRole("link", { name: "Billing" })).toHaveAttribute("href", "/settings/billing");
  });

  it("has no billing link on a self-hosted instance", () => {
    renderNav(true);
    expect(screen.queryByRole("link", { name: "Billing" })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Webhooks" })).toBeInTheDocument();
  });

  it("has no MCP link on a self-hosted instance, which does not serve MCP", () => {
    renderNav(true);
    expect(screen.queryByRole("link", { name: "AI & MCP" })).not.toBeInTheDocument();
  });

  it("links to MCP on the hosted service", () => {
    renderNav(false);
    expect(screen.getByRole("link", { name: "AI & MCP" })).toHaveAttribute("href", "/settings/mcp");
  });
});
