import { type NextRequest, NextResponse } from "next/server";

import { SESSION_COOKIE } from "@/lib/config";
import { CUSTOM_DOMAIN_PATHS, CUSTOM_DOMAIN_ROUTE, customDomainOf } from "@/lib/custom-domain";

/** Pages that need a signed-in user. */
const PROTECTED = [
  "/dashboard",
  "/monitors",
  "/incidents",
  "/status-pages",
  "/maintenance",
  "/reports",
  "/settings",
  "/plans",
  "/subscriptions",
  "/organizations",
  "/onboarding",
];

/** Pages for signed-out users only. */
const GUEST_ONLY = ["/login", "/register", "/forgot-password", "/two-factor", "/link-account"];

/** Paths the routing below leaves alone on the app's own hosts. */
const UNROUTED = ["/api", "/status"];

function matches(pathname: string, prefixes: string[]) {
  return prefixes.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

/**
 * Coarse routing by session cookie. The API remains the authority: an expired
 * token is caught by the app layout, which sends the user back to the login page.
 */
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const domain = customDomainOf(request.headers.get("host"));

  if (domain) {
    return customDomain(request, domain);
  }

  // Only reachable through a custom domain.
  if (matches(pathname, [CUSTOM_DOMAIN_ROUTE])) {
    return new NextResponse(null, { status: 404 });
  }

  if (matches(pathname, UNROUTED)) {
    return NextResponse.next();
  }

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

/**
 * A customer's domain serves its status page and nothing else: no sign-in
 * form or app page appears under a domain we do not control.
 */
function customDomain(request: NextRequest, domain: string) {
  const { pathname } = request.nextUrl;

  if (!CUSTOM_DOMAIN_PATHS.includes(pathname)) {
    return new NextResponse(null, { status: 404 });
  }

  if (pathname !== "/" && pathname !== "/history") {
    return NextResponse.next();
  }

  const url = request.nextUrl.clone();
  url.pathname = `${CUSTOM_DOMAIN_ROUTE}/${encodeURIComponent(domain)}${pathname === "/" ? "" : pathname}`;

  return NextResponse.rewrite(url);
}

export const config = {
  // API routes and status pages run through too, so custom domains reach nothing else.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icon.svg).*)"],
};
