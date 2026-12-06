import { type NextRequest, NextResponse } from "next/server";

import { isLocale, LOCALE_COOKIE, negotiateLocale } from "@/i18n/config";
import { ORGANIZATION_COOKIE, SESSION_COOKIE } from "@/lib/config";
import { backendUrl } from "@/lib/api/server";

/**
 * Backend for frontend: forwards `/api/backend/<path>` to `<BACKEND_URL>/api/v1/<path>`,
 * adding the API token kept in the httpOnly session cookie. The browser never sees
 * the token, and the API does not need to accept cross-origin requests.
 */
async function forward(request: NextRequest, context: RouteContext<"/api/backend/[...path]">) {
  const { path } = await context.params;
  const target = new URL(`${backendUrl()}/api/v1/${path.map(encodeURIComponent).join("/")}`);
  target.search = request.nextUrl.search;

  const headers = new Headers({ Accept: request.headers.get("accept") ?? "application/json" });
  const contentType = request.headers.get("content-type");
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  const organizationId =
    request.headers.get("x-organization-id") ?? request.cookies.get(ORGANIZATION_COOKIE)?.value ?? null;
  // The language the interface is shown in: the chosen one if it is offered, else the browser's best match.
  const chosen = request.cookies.get(LOCALE_COOKIE)?.value;
  const locale = isLocale(chosen) ? chosen : negotiateLocale(request.headers.get("accept-language"));
  const forwardedFor = request.headers.get("x-forwarded-for");
  const userAgent = request.headers.get("user-agent");

  if (contentType) headers.set("Content-Type", contentType);
  if (token) headers.set("Authorization", `Bearer ${token}`);
  if (organizationId) headers.set("X-Organization-Id", organizationId);
  if (locale) headers.set("Accept-Language", locale);
  if (forwardedFor) headers.set("X-Forwarded-For", forwardedFor);
  // The audit log records the person's browser, not this server.
  if (userAgent) headers.set("User-Agent", userAgent);

  const hasBody = !["GET", "HEAD"].includes(request.method);

  let upstream: Response;

  try {
    upstream = await fetch(target, {
      method: request.method,
      headers,
      body: hasBody ? await request.arrayBuffer() : undefined,
      cache: "no-store",
      redirect: "manual",
    });
  } catch {
    return NextResponse.json({ message: "The API is not reachable." }, { status: 502 });
  }

  const responseHeaders = new Headers();

  for (const name of [
    "content-type",
    "content-disposition",
    "cache-control",
    // The public widget is fetched from customer sites, so its CORS answer must pass through.
    "access-control-allow-origin",
    "retry-after",
    "x-ratelimit-limit",
    "x-ratelimit-remaining",
  ]) {
    const value = upstream.headers.get(name);
    if (value) responseHeaders.set(name, value);
  }

  const response = new NextResponse(upstream.body, { status: upstream.status, headers: responseHeaders });

  // The token was revoked or expired: forget it.
  if (upstream.status === 401 && token) {
    response.cookies.delete(SESSION_COOKIE);
  }

  return response;
}

export { forward as GET, forward as POST, forward as PUT, forward as PATCH, forward as DELETE };
