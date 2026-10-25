import { type NextRequest, NextResponse } from "next/server";

import { ApiError } from "@/lib/api/errors";
import { backend } from "@/lib/api/server";
import { statusPageTokenCookie } from "@/lib/public-status";

const SLUG = /^[a-z0-9-]{1,60}$/;

/** Subscribes a visitor to a status page by e-mail; the API sends the confirmation. */
export async function POST(request: NextRequest) {
  const body = (await request.json().catch(() => ({}))) as { slug?: unknown; email?: unknown };

  if (typeof body.slug !== "string" || !SLUG.test(body.slug) || typeof body.email !== "string") {
    return NextResponse.json({ message: "Invalid request." }, { status: 422 });
  }

  const token = request.cookies.get(statusPageTokenCookie(body.slug))?.value;

  try {
    const result = await backend<{ message: string }>(`/public/status-pages/${body.slug}/subscribers`, {
      method: "POST",
      token: null,
      organizationId: null,
      body: { email: body.email },
      headers: token ? { "X-Status-Page-Token": token } : undefined,
    });

    return NextResponse.json({ message: result.message }, { status: 202 });
  } catch (error) {
    const status = error instanceof ApiError ? error.status : 502;
    return NextResponse.json({ message: error instanceof Error ? error.message : "Request failed" }, { status });
  }
}
