import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import McpApprovalPage from "./page";

const { getSession } = vi.hoisted(() => ({ getSession: vi.fn() }));

vi.mock("@/lib/session", () => ({ getSession }));
vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("not found");
  },
}));
vi.mock("@/components/settings/mcp-approvals", () => ({
  McpApprovalReview: ({ organizationId }: { organizationId: string }) => <span>{organizationId}</span>,
}));

const params = Promise.resolve({ id: "approval-id" });

describe("MCP approval deep links", () => {
  it("opens the requested member organization even when another organization is active", async () => {
    getSession.mockResolvedValue({
      organization: { id: "active-org", name: "Active" },
      organizations: [
        { id: "active-org", name: "Active" },
        { id: "approval-org", name: "Approval" },
      ],
    });

    const page = await McpApprovalPage({ params, searchParams: Promise.resolve({ organization: "approval-org" }) });

    expect(renderToStaticMarkup(page)).toContain("approval-org");
    expect(getSession).toHaveBeenCalledWith("/settings/mcp/approvals/approval-id?organization=approval-org");
  });

  it("rejects a deep link for an organization outside the current user's memberships", async () => {
    getSession.mockResolvedValue({ organizations: [{ id: "active-org", name: "Active" }] });

    await expect(
      McpApprovalPage({ params, searchParams: Promise.resolve({ organization: "other-org" }) }),
    ).rejects.toThrow("not found");
  });
});
