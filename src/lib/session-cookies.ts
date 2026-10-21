import "server-only";

import type { NextResponse } from "next/server";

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

export function clearSessionCookies(response: NextResponse) {
  response.cookies.delete(SESSION_COOKIE);
  response.cookies.delete(CHALLENGE_COOKIE);
  response.cookies.delete(ORGANIZATION_COOKIE);
}
