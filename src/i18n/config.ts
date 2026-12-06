/**
 * The languages the interface is offered in. English only for now: messages/tr.json
 * is kept up to date, so adding "tr" back here turns Turkish on again. Saved
 * choices (the locale cookie, an account's or a status page's language) that are
 * not in this list are ignored, not overwritten.
 */
export const locales = ["en"] as const;

/** Whether there is a language to choose: the switchers and language fields hide without one. */
export const hasLocaleChoice = (locales as readonly string[]).length > 1;

export type Locale = (typeof locales)[number];

export const defaultLocale: Locale = "en";

export const LOCALE_COOKIE = "NEXT_LOCALE";

export const TIME_ZONE_COOKIE = "um_tz";

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (locales as readonly string[]).includes(value);
}

/**
 * The best supported locale for an Accept-Language header, e.g. "tr-TR,tr;q=0.9,en;q=0.8".
 */
export function negotiateLocale(acceptLanguage: string | null | undefined): Locale {
  if (!acceptLanguage) {
    return defaultLocale;
  }

  const ranked = acceptLanguage
    .split(",")
    .map((part) => {
      const [tag, ...params] = part.trim().split(";");
      const quality = params.find((param) => param.trim().startsWith("q="));
      return { language: tag.trim().toLowerCase().split("-")[0], q: quality ? Number(quality.trim().slice(2)) : 1 };
    })
    .filter((entry) => entry.language && !Number.isNaN(entry.q))
    .sort((a, b) => b.q - a.q);

  return (ranked.find((entry) => isLocale(entry.language))?.language as Locale | undefined) ?? defaultLocale;
}
