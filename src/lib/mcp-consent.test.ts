import { describe, expect, it } from "vitest";

import { parseMcpConsent } from "./mcp-consent";

const organization = "0b9d6a3e-6f1c-4c8a-9d2e-1a2b3c4d5e6f";

function form(permissions: string[]): FormData {
  const data = new FormData();
  data.set("decision", "approve");
  data.set("organization_id", organization);
  permissions.forEach((permission) => data.append("permissions", permission));
  return data;
}

describe("parseMcpConsent", () => {
  it("accepts the API's multi-word scopes", () => {
    expect(parseMcpConsent(form(["status_pages.write", "on_call.read", "reports.read"]))).toEqual({
      decision: "approve",
      organization_id: organization,
      permissions: ["status_pages.write", "on_call.read", "reports.read"],
    });
  });

  it("rejects malformed scopes", () => {
    expect(parseMcpConsent(form(["reports.delete"]))).toBeNull();
    expect(parseMcpConsent(form(["Reports.read"]))).toBeNull();
    expect(parseMcpConsent(form([]))).toBeNull();
  });
});
