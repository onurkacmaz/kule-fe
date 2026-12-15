"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { ApiError } from "@/lib/api/errors";
import { backend } from "@/lib/api/server";
import type { Envelope } from "@/lib/api/types";
import { SESSION_COOKIE } from "@/lib/config";
import {
  isMcpId,
  isMcpTicket,
  mcpConsentPath,
  parseMcpConsent,
  trustedMcpCompletionUrl,
  type McpConsentState,
} from "@/lib/mcp-consent";

interface Completion {
  ticket: string;
  complete_url: string;
}

export async function submitMcpConsent(
  transaction: string,
  _previous: McpConsentState,
  form: FormData,
): Promise<McpConsentState> {
  if (!isMcpId(transaction)) return { status: "error", error: "expired" };

  const next = encodeURIComponent(mcpConsentPath(transaction));
  if (!(await cookies()).has(SESSION_COOKIE)) redirect(`/login?next=${next}`);

  const consent = parseMcpConsent(form);
  if (!consent) return { status: "error", error: "invalid" };

  try {
    const { data } = await backend<Envelope<Completion>>(`/mcp/oauth/transactions/${transaction}/consent`, {
      organizationId: null,
      method: "POST",
      body: consent,
    });
    const completeUrl = trustedMcpCompletionUrl(data.complete_url, process.env.MCP_SERVER_ORIGIN);

    if (!completeUrl || !isMcpTicket(data.ticket)) {
      return { status: "error", error: "unavailable" };
    }

    return { status: "ready", ticket: data.ticket, completeUrl, decision: consent.decision };
  } catch (error) {
    if (error instanceof ApiError) {
      if (error.status === 401) redirect(`/api/auth/logout?reason=expired&next=${next}`);
      if ([404, 409, 410].includes(error.status)) return { status: "error", error: "expired" };
      if ([402, 403, 422].includes(error.status)) return { status: "error", error: "invalid" };
    }

    return { status: "error", error: "unavailable" };
  }
}
