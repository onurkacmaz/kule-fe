import { type NextRequest, NextResponse } from "next/server";

import { ApiError } from "@/lib/api/errors";
import { backend } from "@/lib/api/server";
import type { Envelope, SignInResult } from "@/lib/api/types";
import { signInDestination, storeSignInResult } from "@/lib/auth-flow";
import { LINK_COOKIE, PASSKEY_COOKIE } from "@/lib/config";
import { clearLinkCookie, clearPasskeyCookie } from "@/lib/session-cookies";

type Body = { password?: unknown; email_code?: unknown; passkey?: { credential?: unknown }; next?: unknown };

/** The one proof to send, password first; the API refuses more than one. */
function proofFrom(body: Body, challengeId: string | undefined): Record<string, unknown> | null {
  if (typeof body.password === "string" && body.password !== "") {
    return { password: body.password };
  }
  if (typeof body.email_code === "string" && body.email_code !== "") {
    return { email_code: body.email_code };
  }
  if (body.passkey && challengeId) {
    return { passkey: { challenge_id: challengeId, credential: body.passkey.credential } };
  }
  return null;
}

/**
 * Proves that the existing account belongs to the person and links the
 * Google/GitHub account to it. The ticket never leaves its httpOnly cookie.
 * A wrong proof keeps the ticket so the person can try again; a used or
 * expired one is dropped.
 */
export async function POST(request: NextRequest) {
  const ticket = request.cookies.get(LINK_COOKIE)?.value;
  if (!ticket) {
    return NextResponse.json({ message: "link_expired" }, { status: 419 });
  }

  const body = (await request.json().catch(() => ({}))) as Body;
  const usedPasskey = Boolean(body.passkey);
  const proof = proofFrom(body, request.cookies.get(PASSKEY_COOKIE)?.value);

  if (!proof) {
    const response = NextResponse.json({ errors: { proof: ["missing"] } }, { status: 422 });
    if (usedPasskey) clearPasskeyCookie(response);
    return response;
  }

  try {
    const { data } = await backend<Envelope<SignInResult>>("/auth/oauth/link", {
      method: "POST",
      token: null,
      organizationId: null,
      body: { ticket, ...proof },
    });

    const next = typeof body.next === "string" ? body.next : "/dashboard";
    const response = NextResponse.json({ redirect: signInDestination(data, next) });
    storeSignInResult(request, response, data);
    clearLinkCookie(response);
    if ("passkey" in proof) clearPasskeyCookie(response);
    return response;
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      const response = NextResponse.json({ message: "link_expired" }, { status: 419 });
      clearLinkCookie(response);
      return response;
    }

    const response =
      error instanceof ApiError
        ? NextResponse.json(error.body ?? { message: error.message }, { status: error.status })
        : NextResponse.json({ message: "The API is not reachable." }, { status: 502 });
    if ("passkey" in proof) clearPasskeyCookie(response);
    return response;
  }
}
