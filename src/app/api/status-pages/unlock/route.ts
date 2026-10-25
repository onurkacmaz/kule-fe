import { type NextRequest, NextResponse } from "next/server";

import { ApiError } from "@/lib/api/errors";
import { backend } from "@/lib/api/server";
import { statusPageTokenCookie } from "@/lib/public-status";

const SLUG = /^[a-z0-9-]{1,60}$/;

/** Exchanges the password of a status page for its access token, kept in an httpOnly cookie. */
export async function POST(request: NextRequest) {
  const body = (await request.json().catch(() => ({}))) as { slug?: unknown; password?: unknown };

  if (typeof body.slug !== "string" || !SLUG.test(body.slug) || typeof body.password !== "string") {
    return NextResponse.json({ message: "Invalid request." }, { status: 422 });
  }

  try {
    const result = await backend<{ data: { token: string | null } }>(`/public/status-pages/${body.slug}/unlock`, {
      method: "POST",
      token: null,
      organizationId: null,
      body: { password: body.password },
    });
    const response = NextResponse.json({ ok: true });

    if (result.data.token) {
      response.cookies.set(statusPageTokenCookie(body.slug), result.data.token, {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: 60 * 60 * 24 * 30,
      });
    }

    return response;
  } catch (error) {
    const status = error instanceof ApiError ? error.status : 502;
    return NextResponse.json({ message: error instanceof Error ? error.message : "Request failed" }, { status });
  }
}
