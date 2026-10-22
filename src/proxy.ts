import { type NextRequest, NextResponse } from "next/server";

import { SESSION_COOKIE } from "@/lib/config";

/** Pages that need a signed-in user. */
const PROTECTED = [
  "/dashboard",
  "/monitors",
  "/incidents",
  "/status-pages",
  "/settings",
  "/plans",
  "/subscriptions",
  "/organizations",
  "/onboarding",
];

/** Pages for signed-out users only. */
const GUEST_ONLY = ["/login", "/register", "/forgot-password", "/two-factor"];

function matches(pathname: string, prefixes: string[]) {
  return prefixes.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

/**
 * Coarse routing by session cookie. The API remains the authority: an expired
 * token is caught by the app layout, which sends the user back to the login page.
 */
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const signedIn = request.cookies.has(SESSION_COOKIE);

  // Signed-out visitors see the landing page; signed-in ones go straight to work.
  if (pathname === "/" && signedIn) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  if (!signedIn && matches(pathname, PROTECTED)) {
    const login = new URL("/login", request.url);
    login.searchParams.set("next", pathname + search);
    return NextResponse.redirect(login);
  }

  if (signedIn && matches(pathname, GUEST_ONLY)) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  // Lets server components know the requested path, e.g. to come back after signing in again.
  const forwarded = new Headers(request.headers);
  forwarded.set("x-pathname", pathname + search);

  return NextResponse.next({ request: { headers: forwarded } });
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|icon.svg|status/).*)"],
};
