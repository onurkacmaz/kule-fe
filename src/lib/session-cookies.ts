import "server-only";

import type { NextRequest, NextResponse } from "next/server";

import { isLocale, LOCALE_COOKIE } from "@/i18n/config";
import type { User } from "@/lib/api/types";
import { CHALLENGE_COOKIE, ORGANIZATION_COOKIE, SESSION_COOKIE, SESSION_MAX_AGE } from "@/lib/config";

const secure = process.env.NODE_ENV === "production";

export function setSessionCookie(response: NextResponse, token: string) {
  response.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure,
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
  response.cookies.delete(CHALLENGE_COOKIE);
}

export function setChallengeCookie(response: NextResponse, challenge: string) {
  response.cookies.set(CHALLENGE_COOKIE, challenge, {
    httpOnly: true,
    secure,
    sameSite: "strict",
    path: "/",
    // The challenge token itself expires after five minutes.
    maxAge: 60 * 5,
  });
}

export function setOrganizationCookie(response: NextResponse, organizationId: string) {
  response.cookies.set(ORGANIZATION_COOKIE, organizationId, {
    httpOnly: true,
    secure,
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
}

export function setLocaleCookie(response: NextResponse, locale: string) {
  response.cookies.set(LOCALE_COOKIE, locale, {
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });
}

/**
 * Signing in on a browser that has no language chosen yet: use the one saved
 * on the account, so the person sees the language they picked elsewhere.
 */
export function adoptAccountLocale(request: NextRequest, response: NextResponse, user: Pick<User, "locale">) {
  if (!request.cookies.has(LOCALE_COOKIE) && isLocale(user.locale)) {
    setLocaleCookie(response, user.locale);
  }
}

export function clearSessionCookies(response: NextResponse) {
  response.cookies.delete(SESSION_COOKIE);
  response.cookies.delete(CHALLENGE_COOKIE);
  response.cookies.delete(ORGANIZATION_COOKIE);
}
