// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NextIntlClientProvider } from "next-intl";
import type { ReactNode } from "react";
import { beforeEach, expect, it, vi } from "vitest";

import en from "../../../messages/en.json";
import { McpApprovalReview } from "./mcp-approvals";
import { McpSettings } from "./mcp-settings";

const { api, switchOrganization } = vi.hoisted(() => ({ api: vi.fn(), switchOrganization: vi.fn() }));

vi.mock("@/lib/api/client", () => ({ api }));
vi.mock("@/lib/session-client", () => ({ switchOrganization }));
vi.mock("@/components/app/session-provider", () => ({
  useSession: () => ({ organization: { id: "org-1" }, user: { id: "user-1" } }),
}));

const t = en.mcp;
const connection = {
  id: "connection-1",
  client_name: "Claude",
  permissions: ["reports.read", "monitors.read", "monitors.write"],
  last_used_at: null,
  revoked_at: null,
};
const approval = {
  id: "approval-1",
  connection_id: connection.id,
  client_name: connection.client_name,
  action: "delete_monitor",
  status: "pending_approval",
  target: { id: "monitor-1", name: "Production API" },
  expires_at: "2027-01-01T12:00:00Z",
};

function paginator<T>(data: T[], page = 1, lastPage = 1) {
  return {
    data,
    current_page: page,
    last_page: lastPage,
    per_page: 1,
    from: data.length ? page : null,
    to: data.length ? page : null,
    total: data.length ? lastPage : 0,
  };
}

function renderSettings(child: ReactNode) {
  const cache = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={cache}>
      <NextIntlClientProvider locale="en" messages={en} timeZone="UTC">
        {child}
      </NextIntlClientProvider>
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  api.mockReset();
  switchOrganization.mockReset();
});

it("keeps existing connection management available when new connections are unavailable", async () => {
  const user = userEvent.setup();
  let permissions = connection.permissions;
  let revokedAt: string | null = null;
  api.mockImplementation(async (path, options) => {
    if (path === "/mcp/eligibility")
      return { data: { eligible: true, available: false, server_url: "https://mcp.kule.watch/mcp" } };
    if (path === "/mcp/approvals") return paginator([]);
    if (path === "/mcp/connections") return paginator([{ ...connection, permissions, revoked_at: revokedAt }]);
    if (options.method === "PATCH") {
      permissions = options.body.permissions;
      return { data: { ...connection, permissions } };
    }
    revokedAt = "2026-12-15T12:00:00Z";
    return null;
  });

  renderSettings(<McpSettings />);
  expect(await screen.findByText(t.unavailable)).toBeInTheDocument();
  expect(screen.queryByText("https://mcp.kule.watch/mcp")).not.toBeInTheDocument();

  await user.click(await screen.findByRole("button", { name: t.manage }));
  await user.click(screen.getByRole("checkbox", { name: "Monitors · Write" }));
  await user.click(screen.getByRole("button", { name: en.common.actions.save }));

  await waitFor(() => {
    expect(api).toHaveBeenCalledWith("/mcp/connections/connection-1", {
      method: "PATCH",
      organizationId: "org-1",
      body: { permissions: ["reports.read", "monitors.read"] },
    });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  await user.click(screen.getByRole("button", { name: t.revoke }));
  await user.click(within(screen.getByRole("alertdialog")).getByRole("button", { name: t.revoke }));

  expect(await screen.findByText(t.revoked)).toBeInTheDocument();
  expect(api).toHaveBeenCalledWith("/mcp/connections/connection-1", { method: "DELETE", organizationId: "org-1" });
});

it("explains the payment requirement and requests the next organization-scoped page", async () => {
  const user = userEvent.setup();
  api.mockImplementation(async (path, options) => {
    if (path === "/mcp/eligibility")
      return { data: { eligible: false, available: true, server_url: "https://mcp.kule.watch/mcp" } };
    if (path === "/mcp/approvals") return paginator([]);
    if (options.query.page === 2) {
      return paginator([{ ...connection, id: "connection-2", client_name: "Cursor" }], 2, 2);
    }
    return paginator([connection], 1, 2);
  });

  renderSettings(<McpSettings />);
  expect(await screen.findByText(t.paymentRequired)).toBeInTheDocument();
  expect(screen.queryByText("https://mcp.kule.watch/mcp")).not.toBeInTheDocument();
  await user.click(await screen.findByRole("button", { name: en.common.pagination.next }));

  expect(await screen.findByText("Cursor")).toBeInTheDocument();
  expect(api).toHaveBeenCalledWith(
    "/mcp/connections",
    expect.objectContaining({ organizationId: "org-1", query: { page: 2 } }),
  );
});

it("shows the exact approval target and confirms deletion before posting the decision", async () => {
  const user = userEvent.setup();
  api.mockImplementation(async (path) => ({
    data: path.endsWith("/approve") ? { ...approval, status: "completed" } : approval,
  }));

  renderSettings(<McpApprovalReview id={approval.id} />);
  expect(await screen.findByText(approval.target.id)).toBeInTheDocument();
  expect(screen.getByText(approval.client_name)).toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: t.approvals.approve }));
  expect(api).toHaveBeenCalledTimes(1);
  await user.click(within(screen.getByRole("alertdialog")).getByRole("button", { name: t.approvals.approve }));

  expect(await screen.findByText(t.approvals.status.completed)).toBeInTheDocument();
  expect(api).toHaveBeenCalledWith("/mcp/approvals/approval-1/approve", { method: "POST", organizationId: "org-1" });
});

it("shows a generic approval preview and a same-origin billing step after confirmation", async () => {
  const user = userEvent.setup();
  const billing = {
    ...approval,
    action: "request_plan_change",
    target: null,
    preview: { plan_id: "plan-1", effective_today: true },
  };
  api.mockImplementation(async (path) => ({
    data: path.endsWith("/approve")
      ? {
          ...billing,
          status: "completed",
          result: { status: "user_action_required", url: `${window.location.origin}/plans` },
        }
      : billing,
  }));

  renderSettings(<McpApprovalReview id={billing.id} organizationId="org-2" organizationName="Second organization" />);
  expect(await screen.findByRole("heading", { name: t.approvals.operations.request_plan_change })).toBeInTheDocument();
  expect(screen.getByText("plan-1")).toBeInTheDocument();
  expect(screen.getByText(t.approvals.fields.plan_id)).toBeInTheDocument();
  expect(screen.getByText(t.approvals.yes)).toBeInTheDocument();
  expect(screen.queryByText(t.approvals.targetId)).not.toBeInTheDocument();

  await user.click(screen.getByRole("button", { name: t.approvals.approveAction }));
  await user.click(within(screen.getByRole("alertdialog")).getByRole("button", { name: t.approvals.approveAction }));

  let failSwitch!: (error: Error) => void;
  switchOrganization.mockReturnValue(
    new Promise<void>((_, reject) => {
      failSwitch = reject;
    }),
  );
  const continueButton = await screen.findByRole("button", { name: t.approvals.continueInKule });
  await user.click(continueButton);
  expect(switchOrganization).toHaveBeenCalledWith("org-2");
  expect(continueButton).toBeDisabled();
  failSwitch(new Error("Cannot switch organizations"));
  await waitFor(() => expect(continueButton).toBeEnabled());
});

it.each(["https://other.example/plans", "/dashboard", "/plans?next=/settings/security"])(
  "ignores approval continuation outside the permitted Kule billing paths: %s",
  async (url) => {
    api.mockResolvedValue({
      data: {
        ...approval,
        action: "request_subscription_cancellation",
        status: "completed",
        target: null,
        result: { status: "user_action_required", url },
      },
    });

    renderSettings(<McpApprovalReview id={approval.id} />);
    expect(await screen.findByText(t.approvals.status.completed)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: t.approvals.continueInKule })).not.toBeInTheDocument();
  },
);
