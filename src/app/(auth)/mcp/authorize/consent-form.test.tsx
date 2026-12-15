// @vitest-environment jsdom
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NextIntlClientProvider } from "next-intl";
import { beforeEach, expect, it, vi } from "vitest";

import en from "../../../../../messages/en.json";
import type { McpConsentOrganization } from "@/lib/mcp-consent";

import { ConsentForm } from "./consent-form";

const { submitMcpConsent } = vi.hoisted(() => ({ submitMcpConsent: vi.fn() }));

vi.mock("./actions", () => ({ submitMcpConsent }));

const transaction = "11111111-1111-4111-8111-111111111111";
const acme = {
  id: "22222222-2222-4222-8222-222222222222",
  name: "Acme",
  permissions: ["monitors.read", "monitors.write"],
};
const beta = { id: "33333333-3333-4333-8333-333333333333", name: "Beta", permissions: ["reports.read"] };

function renderForm(organizations: McpConsentOrganization[]) {
  render(
    <NextIntlClientProvider locale="en" messages={en} timeZone="UTC">
      <ConsentForm transaction={transaction} details={{ client_name: "Test assistant", organizations }} />
    </NextIntlClientProvider>,
  );
}

beforeEach(() => {
  submitMcpConsent.mockReset();
});

it("allows separate read and write permissions and preserves each organization's choices", async () => {
  const user = userEvent.setup();
  submitMcpConsent.mockResolvedValue({ status: "error", error: "invalid" });
  renderForm([acme, beta]);

  const chooser = screen.getByRole("combobox", { name: "Organization" });
  const approve = screen.getByRole("button", { name: "Authorize" });
  expect(approve).toBeDisabled();
  await user.selectOptions(chooser, acme.id);
  expect(screen.getByRole("checkbox", { name: "Monitors · Read" })).toBeChecked();
  expect(screen.getByRole("checkbox", { name: "Monitors · Write" })).not.toBeChecked();

  await user.click(screen.getByRole("checkbox", { name: "Monitors · Read" }));
  await user.click(screen.getByRole("checkbox", { name: "Monitors · Write" }));

  await user.selectOptions(chooser, beta.id);
  expect(screen.queryByRole("checkbox", { name: "Monitors · Write" })).not.toBeInTheDocument();
  expect(screen.getByRole("checkbox", { name: "Reports · Read" })).toBeChecked();

  await user.selectOptions(chooser, acme.id);
  expect(screen.getByRole("checkbox", { name: "Monitors · Write" })).toBeChecked();
  await user.click(approve);

  await waitFor(() => expect(submitMcpConsent).toHaveBeenCalledOnce());
  const submitted = submitMcpConsent.mock.calls[0][2] as FormData;
  expect(submitted.get("decision")).toBe("approve");
  expect(submitted.get("organization_id")).toBe(acme.id);
  expect(submitted.getAll("permissions")).toEqual(["monitors.write"]);
  expect(await screen.findByRole("alert")).toHaveTextContent(en.mcp.consent.errors.invalid);
});

it("allows denial without an eligible organization and posts the ticket outside the URL", async () => {
  const user = userEvent.setup();
  submitMcpConsent.mockResolvedValue({
    status: "ready",
    ticket: "b".repeat(64),
    completeUrl: "https://mcp.kule.watch/oauth/mcp/complete",
    decision: "deny",
  });
  renderForm([]);

  expect(screen.getByRole("status")).toHaveTextContent(en.mcp.consent.noEligibleOrganizations);
  expect(screen.getByRole("button", { name: "Authorize" })).toBeDisabled();
  await user.click(screen.getByRole("button", { name: "Deny access" }));

  const next = await screen.findByRole("button", { name: "Continue" });
  const handoff = next.closest("form");
  expect(handoff?.method).toBe("post");
  expect(handoff?.action).toBe("https://mcp.kule.watch/oauth/mcp/complete");
  expect(handoff?.querySelector('input[name="transaction"]')).toHaveValue(transaction);
  expect(handoff?.querySelector('input[name="ticket"]')).toHaveValue("b".repeat(64));
});
