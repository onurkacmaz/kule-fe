/** Up to two initials for an avatar, e.g. "Ayşe Demir" → "AD". */
export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);

  if (parts.length === 0) {
    return "?";
  }

  const first = parts[0][0] ?? "";
  const last = parts.length > 1 ? (parts[parts.length - 1][0] ?? "") : "";

  return (first + last).toLocaleUpperCase();
}

/** Uptime as a locale-aware percentage with up to two decimals (three just below 100%): "99.95%", "%99,95". */
export function formatUptime(value: number | null | undefined, locale: string): string {
  if (value === null || value === undefined) {
    return "—";
  }

  return new Intl.NumberFormat(locale, {
    style: "percent",
    maximumFractionDigits: value >= 99.99 && value < 100 ? 3 : 2,
  }).format(value / 100);
}

export function formatMs(value: number | null | undefined, locale: string): string {
  if (value === null || value === undefined) {
    return "—";
  }

  return `${new Intl.NumberFormat(locale).format(Math.round(value))} ms`;
}
