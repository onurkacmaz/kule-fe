import { type NextRequest, NextResponse } from "next/server";

import { ApiError } from "@/lib/api/errors";
import { backend } from "@/lib/api/server";
import { SESSION_COOKIE } from "@/lib/config";
import type { Envelope, SignInResult } from "@/lib/api/types";
import { applySignInResult, oauthCallbackUrl, type OAuthErrorCode, oauthErrorRedirect } from "@/lib/auth-flow";
import { clearOAuthCookie, isSocialProvider, readOAuthCookie } from "@/lib/session-cookies";

type Context = { params: Promise<{ provider: string }> };

/** Which message a failed exchange shows, from the field the API complained about. */
function errorCode(error: unknown): OAuthErrorCode {
  if (!(error instanceof ApiError) || error.status !== 422) {
    return "failed";
  }

  const fields = error.fieldErrors;
  if (fields.email) return "unverified_email";
  if (fields.provider) return "already_linked";
  if (fields.state) return "interrupted";
  return "failed";
}

/**
 * Where Google/GitHub send the browser back. The code is exchanged by the API;
 * this route only checks the state against its cookie and stores the result.
 * The oauth cookie is single use: every outcome clears it.
 */
export async function GET(request: NextRequest, { params }: Context) {
  const { provider } = await params;
  if (!isSocialProvider(provider)) {
    return NextResponse.json({ message: "Not Found" }, { status: 404 });
  }

  const search = request.nextUrl.searchParams;
  const pending = readOAuthCookie(request);
  const finish = (response: NextResponse) => {
    clearOAuthCookie(response);
    return response;
  };

  // No cookie (blocked, another browser, the back button), or not this round trip.
  if (!pending || pending.provider !== provider || pending.state !== search.get("state")) {
    // Without the cookie the intent is lost; a signed-in person was connecting
    // from the settings, so that is where the error belongs.
    const intent = pending?.intent ?? (request.cookies.has(SESSION_COOKIE) ? "connect" : "login");
    return finish(oauthErrorRedirect(request, intent, "interrupted", pending?.next));
  }

  const code = search.get("code");
  if (search.get("error") || !code) {
    const reason = search.get("error") === "access_denied" ? "cancelled" : "failed";
    return finish(oauthErrorRedirect(request, pending.intent, reason, pending.next));
  }

  try {
    const { data } = await backend<Envelope<SignInResult>>(`/auth/oauth/${provider}/callback`, {
      method: "POST",
      ...(pending.intent === "login" ? { token: null } : {}),
      organizationId: null,
      body: { code, state: pending.state, redirect_uri: oauthCallbackUrl(request, provider) },
    });

    return finish(applySignInResult(request, data, pending.next ?? "/dashboard"));
  } catch (error) {
    return finish(oauthErrorRedirect(request, pending.intent, errorCode(error), pending.next));
  }
}
