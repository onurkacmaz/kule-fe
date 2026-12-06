import { type NextRequest, NextResponse } from "next/server";

import { ApiError } from "@/lib/api/errors";
import { backend } from "@/lib/api/server";
import type { Envelope, User } from "@/lib/api/types";
import { safeNext } from "@/lib/navigation";
import { adoptAccountLocale, clearPasskeyCookie, readPasskeyCookie, setSessionCookie } from "@/lib/session-cookies";

type PasskeyLogin = Envelope<User & { token: string }>;

/**
 * Finishes a passkey sign-in. A passkey is two factors on its own, so there is
 * no two-factor step after it. The challenge is single use: it is cleared
 * whatever the outcome.
 */
export async function POST(request: NextRequest) {
  const body = (await request.json().catch(() => ({}))) as { credential?: unknown; next?: unknown; autofill?: unknown };
  const slot = body.autofill === true ? "autofill" : "modal";
  const challengeId = readPasskeyCookie(request, slot);
  if (!challengeId) {
    return NextResponse.json({ message: "challenge_expired" }, { status: 419 });
  }

  try {
    const { data } = await backend<PasskeyLogin>("/auth/passkeys/login", {
      method: "POST",
      token: null,
      organizationId: null,
      body: { challenge_id: challengeId, credential: body.credential },
    });

    const response = NextResponse.json({ redirect: safeNext(typeof body.next === "string" ? body.next : null) });
    setSessionCookie(response, data.token);
    adoptAccountLocale(request, response, data);
    clearPasskeyCookie(response, slot);
    return response;
  } catch (error) {
    const response =
      error instanceof ApiError
        ? NextResponse.json(error.body ?? { message: error.message }, { status: error.status })
        : NextResponse.json({ message: "The API is not reachable." }, { status: 502 });
    clearPasskeyCookie(response, slot);
    return response;
  }
}
