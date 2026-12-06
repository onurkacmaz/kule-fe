import { type NextRequest, NextResponse } from "next/server";

import { ApiError } from "@/lib/api/errors";
import { backend } from "@/lib/api/server";
import type { Envelope } from "@/lib/api/types";
import { oauthCallbackUrl, oauthErrorRedirect } from "@/lib/auth-flow";
import { safeNext } from "@/lib/navigation";
import { isSocialProvider, type OAuthIntent, type SocialProvider, setOAuthCookie } from "@/lib/session-cookies";

type Context = { params: Promise<{ provider: string }> };
type Redirect = Envelope<{ url: string; state: string }>;

async function authorize(request: NextRequest, provider: SocialProvider, intent: OAuthIntent) {
  return backend<Redirect>(`/auth/oauth/${provider}/redirect`, {
    method: "POST",
    // A sign-in starts signed out; a connect is made by the signed-in person.
    ...(intent === "login" ? { token: null } : {}),
    organizationId: null,
    body: { redirect_uri: oauthCallbackUrl(request, provider), intent },
  });
}

/** Starts a Google/GitHub sign-in: a plain link on the login and register pages. */
export async function GET(request: NextRequest, { params }: Context) {
  const { provider } = await params;
  if (!isSocialProvider(provider)) {
    return NextResponse.json({ message: "Not Found" }, { status: 404 });
  }

  const next = safeNext(request.nextUrl.searchParams.get("next"));

  try {
    const { data } = await authorize(request, provider, "login");
    const response = NextResponse.redirect(data.url, 303);
    setOAuthCookie(response, { state: data.state, provider, intent: "login", next });
    return response;
  } catch {
    return oauthErrorRedirect(request, "login", "failed", next);
  }
}

/**
 * Starts connecting Google/GitHub to the signed-in account. JSON rather than a
 * redirect, so a 423 reaches the page, which confirms the identity and retries.
 */
export async function POST(request: NextRequest, { params }: Context) {
  const { provider } = await params;
  if (!isSocialProvider(provider)) {
    return NextResponse.json({ message: "Not Found" }, { status: 404 });
  }

  try {
    const { data } = await authorize(request, provider, "connect");
    const response = NextResponse.json({ url: data.url });
    setOAuthCookie(response, { state: data.state, provider, intent: "connect", next: "/settings/security" });
    return response;
  } catch (error) {
    if (error instanceof ApiError) {
      return NextResponse.json(error.body ?? { message: error.message }, { status: error.status });
    }

    return NextResponse.json({ message: "The API is not reachable." }, { status: 502 });
  }
}
