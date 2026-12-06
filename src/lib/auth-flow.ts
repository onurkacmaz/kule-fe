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
      return result.new_user ? `/onboarding?${new URLSearchParams({ next: target })}` : target;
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
