import "server-only";

import { cookies } from "next/headers";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getMessages } from "next-intl/server";

import { isLocale, LOCALE_COOKIE, type Locale } from "@/i18n/config";

/**
 * The language a public status page is shown in: the visitor's choice when
 * they made one with the language switcher, the page's own otherwise.
 */
export async function publicPageLocale(language: string | null | undefined): Promise<Locale> {
  const chosen = (await cookies()).get(LOCALE_COOKIE)?.value;
  const current = (await getLocale()) as Locale;

  if (isLocale(chosen)) return chosen;

  return isLocale(language) ? language : current;
}

/** Client components below render in the page's language. */
export async function PublicLocale({ locale, children }: { locale: Locale; children: React.ReactNode }) {
  return (
    <NextIntlClientProvider locale={locale} messages={await getMessages({ locale })}>
      {children}
    </NextIntlClientProvider>
  );
}
