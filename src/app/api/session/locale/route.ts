import { type NextRequest, NextResponse } from "next/server";

import { isLocale, LOCALE_COOKIE } from "@/i18n/config";

export async function POST(request: NextRequest) {
  const body = (await request.json().catch(() => ({}))) as { locale?: unknown };

  if (!isLocale(body.locale)) {
    return NextResponse.json({ message: "Unsupported language." }, { status: 422 });
  }

  const response = NextResponse.json({ locale: body.locale });
  response.cookies.set(LOCALE_COOKIE, body.locale, {
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });
  return response;
}
