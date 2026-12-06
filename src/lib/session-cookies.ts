import "server-only";

import type { NextRequest, NextResponse } from "next/server";

import { isLocale, LOCALE_COOKIE } from "@/i18n/config";
import type { User } from "@/lib/api/types";
import {
  CHALLENGE_COOKIE,
  LINK_COOKIE,
  OAUTH_COOKIE,
  ORGANIZATION_COOKIE,
  PASSKEY_AUTOFILL_COOKIE,
  PASSKEY_COOKIE,
  SESSION_COOKIE,
  SESSION_MAX_AGE,
} from "@/lib/config";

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

export type SocialProvider = "google" | "github";
export type OAuthIntent = "login" | "connect";

export interface OAuthCookie {
  state: string;
  provider: SocialProvider;
  intent: OAuthIntent;
  next?: string;
}

export function isSocialProvider(value: unknown): value is SocialProvider {
  return value === "google" || value === "github";
}

/**
 * Lax, not strict: the browser comes back from Google or GitHub with a
 * top-level navigation, which a strict cookie would not ride along with.
 */
export function setOAuthCookie(response: NextResponse, value: OAuthCookie) {
  response.cookies.set(OAUTH_COOKIE, JSON.stringify(value), {
    httpOnly: true,
    secure,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 10,
  });
}

/** The pending OAuth round trip, or null when the cookie is missing or not one we wrote. */
export function readOAuthCookie(request: NextRequest): OAuthCookie | null {
  const raw = request.cookies.get(OAUTH_COOKIE)?.value;
  if (!raw) {
    return null;
  }

  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return null;
  }

  if (typeof value !== "object" || value === null) {
    return null;
  }

  const { state, provider, intent, next } = value as Record<string, unknown>;
  if (typeof state !== "string" || state === "" || !isSocialProvider(provider)) {
    return null;
  }
  if (intent !== "login" && intent !== "connect") {
    return null;
  }

  return { state, provider, intent, ...(typeof next === "string" ? { next } : {}) };
}

export function clearOAuthCookie(response: NextResponse) {
  response.cookies.delete(OAUTH_COOKIE);
}

export function setLinkCookie(response: NextResponse, ticket: string) {
  // Lax, not Strict: it is set on the way back from Google/GitHub, and the
  // browser drops Strict cookies on that redirect, so /link-account would
  // never see it. httpOnly and ten minutes keep the ticket's reach small.
  response.cookies.set(LINK_COOKIE, ticket, {
    httpOnly: true,
    secure,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 10,
  });
}

export function clearLinkCookie(response: NextResponse) {
  response.cookies.delete(LINK_COOKIE);
}

export type PasskeySlot = "modal" | "autofill";

function passkeyCookieName(slot: PasskeySlot) {
  return slot === "autofill" ? PASSKEY_AUTOFILL_COOKIE : PASSKEY_COOKIE;
}

export function readPasskeyCookie(request: NextRequest, slot: PasskeySlot = "modal") {
  return request.cookies.get(passkeyCookieName(slot))?.value;
}

export function setPasskeyCookie(response: NextResponse, challengeId: string, slot: PasskeySlot = "modal") {
  response.cookies.set(passkeyCookieName(slot), challengeId, {
    httpOnly: true,
    secure,
    sameSite: "strict",
    path: "/",
    maxAge: 60 * 5,
  });
}

export function clearPasskeyCookie(response: NextResponse, slot: PasskeySlot = "modal") {
  response.cookies.delete(passkeyCookieName(slot));
}
