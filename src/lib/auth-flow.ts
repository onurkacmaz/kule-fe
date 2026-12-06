import "server-only";

import { type NextRequest, NextResponse } from "next/server";

import type { SignInResult } from "@/lib/api/types";
import { safeNext } from "@/lib/navigation";
import { publicOrigin } from "@/lib/request-origin";
import { adoptAccountLocale, setChallengeCookie, setLinkCookie, setSessionCookie } from "@/lib/session-cookies";

/** The same-site path a sign-in result leads to, with `next` carried along. */
export function signInDestination(result: SignInResult, next: string): string {
  const target = safeNext(next);

  switch (result.result) {
    case "authenticated":
      // A new account has no organization yet; the app sends it to onboarding
      // itself, the same way it does after a password sign-up. Going to `next`
      // first lets an invitation link end on the invitation.
      return target;
    case "two_factor_required":
      return `/two-factor?${new URLSearchParams({ next: target })}`;
    case "link_required":
      return `/link-account?${new URLSearchParams({
        next: target,
        provider: result.provider,
        email: result.email,
        methods: result.methods.join(","),
      })}`;
    case "connected":
      return `/settings/security?${new URLSearchParams({ connected: result.provider })}`;
  }
}

/** Writes the cookie a sign-in result needs onto the response. */
export function storeSignInResult(request: NextRequest, response: NextResponse, result: SignInResult) {
  switch (result.result) {
    case "authenticated":
      setSessionCookie(response, result.token);
      adoptAccountLocale(request, response, { locale: result.locale ?? null });
      break;
    case "two_factor_required":
      setChallengeCookie(response, result.token);
      break;
    case "link_required":
      setLinkCookie(response, result.ticket);
      break;
  }
}

/**
 * The single place that turns a sign-in result into cookies and a redirect,
 * so every way in (Google, GitHub, a confirmed link) ends the same way.
 */
export function applySignInResult(request: NextRequest, result: SignInResult, next: string): NextResponse {
  const response = NextResponse.redirect(`${publicOrigin(request)}${signInDestination(result, next)}`, 303);
  storeSignInResult(request, response, result);
  return response;
}

export type OAuthErrorCode = "interrupted" | "cancelled" | "unverified_email" | "already_linked" | "failed";

/** The callback URL registered with Google/GitHub, built from the address the visitor used. */
export function oauthCallbackUrl(request: NextRequest, provider: string): string {
  return `${publicOrigin(request)}/api/auth/oauth/${provider}/callback`;
}

/**
 * Back to where the round trip started, with a code the page translates: the
 * login page for a sign-in (keeping `next`), the security settings for a connect.
 */
export function oauthErrorRedirect(
  request: NextRequest,
  intent: "login" | "connect",
  code: OAuthErrorCode,
  next?: string,
): NextResponse {
  const query = new URLSearchParams({ oauth_error: code });
  const path = intent === "connect" ? "/settings/security" : "/login";

  if (intent === "login" && next && safeNext(next) !== "/dashboard") {
    query.set("next", safeNext(next));
  }

  return NextResponse.redirect(`${publicOrigin(request)}${path}?${query}`, 303);
}
