export interface McpConsentOrganization {
  id: string;
  name: string;
  permissions: string[];
}

export interface McpConsentTransaction {
  client_name: string;
  organizations: McpConsentOrganization[];
}

export type McpConsentDecision =
  { decision: "approve"; organization_id: string; permissions: string[] } | { decision: "deny" };

export type McpConsentState =
  | { status: "idle" }
  | { status: "error"; error: "invalid" | "unavailable" | "expired" }
  | { status: "ready"; ticket: string; completeUrl: string; decision: McpConsentDecision["decision"] };

export const DEFAULT_MCP_READ_PERMISSIONS = ["monitors.read", "incidents.read", "reports.read"];

const UUID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const PERMISSION = /^[a-z][a-z0-9_]*\.(read|write)$/;
const TICKET = /^[a-zA-Z0-9_-]{32,256}$/;
const MCP_ORIGIN = "https://mcp.kule.watch";

export function isMcpId(value: unknown): value is string {
  return typeof value === "string" && UUID.test(value);
}

export function isMcpTicket(value: unknown): value is string {
  return typeof value === "string" && TICKET.test(value);
}

export function mcpConsentPath(transaction: string): string {
  return `/mcp/authorize?${new URLSearchParams({ transaction })}`;
}

export function parseMcpConsent(form: FormData): McpConsentDecision | null {
  const decision = form.get("decision");
  if (decision === "deny") {
    return { decision };
  }

  const organization = form.get("organization_id");
  const permissions = form
    .getAll("permissions")
    .filter((permission): permission is string => typeof permission === "string");
  if (
    decision !== "approve" ||
    !isMcpId(organization) ||
    permissions.length === 0 ||
    permissions.length > 64 ||
    !permissions.every((permission) => permission.length <= 80 && PERMISSION.test(permission))
  ) {
    return null;
  }

  return { decision, organization_id: organization, permissions: [...new Set(permissions)] };
}

export function trustedMcpCompletionUrl(value: unknown, configuredOrigin = MCP_ORIGIN): string | null {
  if (typeof value !== "string") return null;

  try {
    const origin = new URL(configuredOrigin);
    const url = new URL(value);
    const local = ["localhost", "127.0.0.1", "[::1]"].includes(origin.hostname);

    if (
      (origin.protocol !== "https:" && !(local && origin.protocol === "http:")) ||
      origin.href !== `${origin.origin}/` ||
      url.href !== `${origin.origin}/oauth/mcp/complete`
    ) {
      return null;
    }

    return url.href;
  } catch {
    return null;
  }
}
