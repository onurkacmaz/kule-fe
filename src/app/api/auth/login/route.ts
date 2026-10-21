import { type NextRequest, NextResponse } from "next/server";

import { ApiError } from "@/lib/api/errors";
import { backend } from "@/lib/api/server";
import type { Envelope, User } from "@/lib/api/types";
import { adoptAccountLocale, setChallengeCookie, setSessionCookie } from "@/lib/session-cookies";

type LoginResult = Envelope<User & { token: string; two_factor_required: boolean }>;

/**
 * Logs in. The API token goes into an httpOnly cookie; with two-factor
 * authentication, the challenge token does instead, until the code is confirmed.
 */
export async function POST(request: NextRequest) {
  const body = (await request.json().catch(() => ({}))) as { email?: unknown; password?: unknown };

  try {
    const result = await backend<LoginResult>("/auth/login", {
      method: "POST",
      token: null,
      organizationId: null,
      body: { email: body.email, password: body.password },
    });

    if (result.data.two_factor_required) {
      const response = NextResponse.json({ status: "two_factor_required" });
      setChallengeCookie(response, result.data.token);
      return response;
    }

    const response = NextResponse.json({ status: "authenticated" });
    setSessionCookie(response, result.data.token);
    adoptAccountLocale(request, response, result.data);
    return response;
  } catch (error) {
    if (error instanceof ApiError) {
      return NextResponse.json(error.body ?? { message: error.message }, { status: error.status });
    }

    return NextResponse.json({ message: "The API is not reachable." }, { status: 502 });
  }
}
