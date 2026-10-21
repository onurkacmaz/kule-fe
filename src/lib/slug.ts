const TURKISH: Record<string, string> = { ç: "c", ğ: "g", ı: "i", İ: "i", ö: "o", ş: "s", ü: "u" };

/** A URL slug like the API accepts: lowercase letters, digits and single hyphens. */
export function slugify(value: string, maxLength = 60): string {
  return value
    .replace(/[çğıİöşü]/gi, (char) => TURKISH[char] ?? TURKISH[char.toLowerCase()] ?? char)
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, maxLength)
    .replace(/-+$/g, "");
}

export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
