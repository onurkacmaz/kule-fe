import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { ApiError } from "@/lib/api/errors";

import { submitMcpConsent } from "./actions";

const { backend, cookies, redirect } = vi.hoisted(() => ({
  backend: vi.fn(),
  cookies: vi.fn(),
  redirect: vi.fn((path: string) => {
    throw new Error(path);
  }),
}));

vi.mock("@/lib/api/server", () => ({ backend }));
vi.mock("next/headers", () => ({ cookies }));
vi.mock("next/navigation", () => ({ redirect }));

const transaction = "11111111-1111-4111-8111-111111111111";
const organization = "22222222-2222-4222-8222-222222222222";
const ticket = "a".repeat(64);
const completion = "https://mcp.kule.watch/oauth/mcp/complete";

function approval() {
  const form = new FormData();
  form.set("decision", "approve");
  form.set("organization_id", organization);
  form.append("permissions", "monitors.read");
  form.append("permissions", "reports.read");
  return form;
}

beforeEach(() => {
  backend.mockReset();
  cookies.mockResolvedValue({ has: () => true });
  vi.stubEnv("MCP_SERVER_ORIGIN", "https://mcp.kule.watch");
});

afterEach(() => {
  vi.unstubAllEnvs();
});

it("sends only selected permissions and creates the fixed-origin form handoff", async () => {
  backend.mockResolvedValue({ data: { ticket, complete_url: completion } });

  await expect(submitMcpConsent(transaction, { status: "idle" }, approval())).resolves.toEqual({
    status: "ready",
    ticket,
    completeUrl: completion,
    decision: "approve",
  });
  expect(backend).toHaveBeenCalledWith(`/mcp/oauth/transactions/${transaction}/consent`, {
    organizationId: null,
    method: "POST",
    body: { decision: "approve", organization_id: organization, permissions: ["monitors.read", "reports.read"] },
  });
});

it.each([
  "https://elsewhere.example/oauth/mcp/complete",
  "https://mcp.kule.watch/oauth/mcp/complete?redirect=https://elsewhere.example/",
  "https://mcp.kule.watch/another-path",
  "https://name:password@mcp.kule.watch/oauth/mcp/complete",
])("refuses to hand off the ticket to %s", async (complete_url) => {
  backend.mockResolvedValue({ data: { ticket, complete_url } });

  await expect(submitMcpConsent(transaction, { status: "idle" }, approval())).resolves.toEqual({
    status: "error",
    error: "unavailable",
  });
});

it("cancels the OAuth request without including permission or organization fields", async () => {
  const form = approval();
  form.set("decision", "deny");
  backend.mockResolvedValue({ data: { ticket, complete_url: completion } });

  await expect(submitMcpConsent(transaction, { status: "idle" }, form)).resolves.toMatchObject({ decision: "deny" });
  expect(backend).toHaveBeenCalledWith(`/mcp/oauth/transactions/${transaction}/consent`, {
    organizationId: null,
    method: "POST",
    body: { decision: "deny" },
  });
});

it("preserves the consent destination when the Kule session expired", async () => {
  backend.mockRejectedValue(new ApiError(401, "Unauthorized", null));

  await expect(submitMcpConsent(transaction, { status: "idle" }, approval())).rejects.toThrow(
    `/api/auth/logout?reason=expired&next=${encodeURIComponent(`/mcp/authorize?transaction=${transaction}`)}`,
  );
});
