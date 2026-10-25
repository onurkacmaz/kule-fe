import { type NextRequest, NextResponse } from "next/server";

import { ApiError } from "@/lib/api/errors";
import { backend } from "@/lib/api/server";
import { statusPageTokenCookie } from "@/lib/public-status";

const SLUG = /^[a-z0-9-]{1,60}$/;

const CHANNELS = ["email", "slack", "webhook"];

/**
 * Subscribes a visitor to a status page by e-mail (the API sends the
 * confirmation), or a Slack or generic webhook (subscribed at once).
 */
export async function POST(request: NextRequest) {
  const body = (await request.json().catch(() => ({}))) as {
    slug?: unknown;
    email?: unknown;
    channel?: unknown;
    webhook_url?: unknown;
  };
  const channel = typeof body.channel === "string" && CHANNELS.includes(body.channel) ? body.channel : "email";
  const target = channel === "email" ? body.email : body.webhook_url;

  if (typeof body.slug !== "string" || !SLUG.test(body.slug) || typeof target !== "string") {
    return NextResponse.json({ message: "Invalid request." }, { status: 422 });
  }

  const token = request.cookies.get(statusPageTokenCookie(body.slug))?.value;

  try {
    const result = await backend<{ message: string }>(`/public/status-pages/${body.slug}/subscribers`, {
      method: "POST",
      token: null,
      organizationId: null,
      body: channel === "email" ? { email: target } : { channel, webhook_url: target },
      headers: token ? { "X-Status-Page-Token": token } : undefined,
    });

    return NextResponse.json({ message: result.message }, { status: channel === "email" ? 202 : 201 });
  } catch (error) {
    const status = error instanceof ApiError ? error.status : 502;
    return NextResponse.json({ message: error instanceof Error ? error.message : "Request failed" }, { status });
  }
}
