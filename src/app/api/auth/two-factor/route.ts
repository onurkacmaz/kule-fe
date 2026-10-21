import { type NextRequest, NextResponse } from "next/server";

import { CHALLENGE_COOKIE } from "@/lib/config";
import { ApiError } from "@/lib/api/errors";
import { backend } from "@/lib/api/server";
import type { Envelope, User } from "@/lib/api/types";
import { adoptAccountLocale, setSessionCookie } from "@/lib/session-cookies";

/** Second login step: exchanges the challenge and a code (or recovery code) for an API token. */
export async function POST(request: NextRequest) {
  const challenge = request.cookies.get(CHALLENGE_COOKIE)?.value;

  if (!challenge) {
    return NextResponse.json({ message: "challenge_expired" }, { status: 419 });
  }

  const body = (await request.json().catch(() => ({}))) as { code?: unknown; recovery_code?: unknown };

  try {
    const result = await backend<Envelope<User & { token: string }>>("/2fa/challenge", {
      method: "POST",
      token: null,
      organizationId: null,
      body: {
        jwt: challenge,
        code: typeof body.code === "string" && body.code !== "" ? body.code : undefined,
        recovery_code:
          typeof body.recovery_code === "string" && body.recovery_code !== "" ? body.recovery_code : undefined,
      },
    });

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
