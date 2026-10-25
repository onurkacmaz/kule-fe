import { type NextRequest, NextResponse } from "next/server";

import { SESSION_COOKIE } from "@/lib/config";
import { backend } from "@/lib/api/server";
import { publicOrigin } from "@/lib/request-origin";
import { clearSessionCookies } from "@/lib/session-cookies";

/** Revokes the API token (on every device with `all_devices`) and forgets the session. */
export async function POST(request: NextRequest) {
  const body = (await request.json().catch(() => ({}))) as { all_devices?: unknown };
  const token = request.cookies.get(SESSION_COOKIE)?.value;

  if (token) {
    // The session ends here even if the API cannot be reached.
    await backend("/auth/logout", {
      method: "POST",
      token,
      organizationId: null,
      body: { all_devices: body.all_devices === true },
    }).catch(() => undefined);
  }

  const response = NextResponse.json({ status: "logged_out" });
  clearSessionCookies(response);
  return response;
}

/** Used when the API rejects the token: clears the cookies and returns to the login page. */
export async function GET(request: NextRequest) {
  const next = request.nextUrl.searchParams.get("next");
  const login = new URL("/login", publicOrigin(request));

  if (next && next.startsWith("/") && !next.startsWith("//")) {
    login.searchParams.set("next", next);
  }
  if (request.nextUrl.searchParams.get("reason") === "expired") {
    login.searchParams.set("expired", "1");
  }

  const response = NextResponse.redirect(login);
  clearSessionCookies(response);
  return response;
}
