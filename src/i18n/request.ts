import { cookies, headers } from "next/headers";
import { getRequestConfig } from "next-intl/server";

import { isLocale, LOCALE_COOKIE, negotiateLocale, TIME_ZONE_COOKIE } from "./config";

function isTimeZone(value: string | undefined): value is string {
  if (!value) return false;

  try {
    new Intl.DateTimeFormat("en", { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

export default getRequestConfig(async ({ locale: requested }) => {
  const store = await cookies();
  const cookieLocale = store.get(LOCALE_COOKIE)?.value;
  const cookieTimeZone = store.get(TIME_ZONE_COOKIE)?.value;
  // An explicit locale (`getTranslations({ locale })`) wins, e.g. a status page shown in its own language.
  const locale = isLocale(requested)
    ? requested
    : isLocale(cookieLocale)
      ? cookieLocale
      : negotiateLocale((await headers()).get("accept-language"));

  return {
    locale,
    // The browser's time zone, reported by <TimeZoneCookie />, so server and client render the same times.
    timeZone: isTimeZone(cookieTimeZone) ? cookieTimeZone : "UTC",
    messages: (await import(`../../messages/${locale}.json`)).default,
  };
});
