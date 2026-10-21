import { type NextRequest, NextResponse } from "next/server";

import { isLocale } from "@/i18n/config";
import { backend } from "@/lib/api/server";
import { SESSION_COOKIE } from "@/lib/config";
import { setLocaleCookie } from "@/lib/session-cookies";

/**
 * Switches the interface language. Signed in, the account keeps it too, so
 * e-mails are written in the same language.
 */
export async function POST(request: NextRequest) {
  const body = (await request.json().catch(() => ({}))) as { locale?: unknown };

  if (!isLocale(body.locale)) {
    return NextResponse.json({ message: "Unsupported language." }, { status: 422 });
  }

  if (request.cookies.has(SESSION_COOKIE)) {
    // The interface switches either way; the account follows on the next change if this fails.
    await backend("/auth/profile", {
      method: "PUT",
      organizationId: null,
      locale: body.locale,
      body: { locale: body.locale },
    }).catch(() => undefined);
  }

  const response = NextResponse.json({ locale: body.locale });
  setLocaleCookie(response, body.locale);
  return response;
}
