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

type DurationUnit = "shortSeconds" | "shortMinutes" | "shortHours" | "shortDays";

/**
 * A number of seconds as a compact duration: "45s", "12m", "3h 20m", "2d 4h".
 * `unit` renders one unit, normally `t` scoped to `common.time`.
 */
export function formatDuration(totalSeconds: number, unit: (key: DurationUnit, values: { count: number }) => string) {
  const seconds = Math.max(0, Math.round(totalSeconds));

  if (seconds < 60) {
    return unit("shortSeconds", { count: seconds });
  }

  const minutes = Math.floor(seconds / 60);

  if (minutes < 60) {
    return unit("shortMinutes", { count: minutes });
  }

  const hours = Math.floor(minutes / 60);

  if (hours < 24) {
    const rest = minutes % 60;
    return rest
      ? `${unit("shortHours", { count: hours })} ${unit("shortMinutes", { count: rest })}`
      : unit("shortHours", { count: hours });
  }

  const days = Math.floor(hours / 24);
  const rest = hours % 24;

  return rest
    ? `${unit("shortDays", { count: days })} ${unit("shortHours", { count: rest })}`
    : unit("shortDays", { count: days });
}
