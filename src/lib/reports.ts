/**
 * The reports page's pure parts: which days a range covers, how it is kept in
 * the address, which way a figure moved and how the day cells are colored.
 * Dates are calendar days (YYYY-MM-DD) of the organization's time zone.
 */

export type RangePreset = "7d" | "30d" | "90d" | "this-month" | "last-month" | "custom";

/** A preset, or a calendar month as YYYY-MM. */
export type RangeChoice = RangePreset | `${number}-${number}`;

export interface ReportSearch {
  range: RangeChoice;
  from: string;
  to: string;
  tag: string | null;
  compare: boolean;
}

export const DEFAULT_RANGE: RangePreset = "30d";
export const MAX_RANGE_DAYS = 366;

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/;

/** Today in a time zone, as YYYY-MM-DD. */
export function todayIn(timeZone: string, now: Date = new Date()): string {
  try {
    return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(
      now,
    );
  } catch {
    return new Intl.DateTimeFormat("en-CA", { year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
  }
}

/** Calendar arithmetic on YYYY-MM-DD, free of the browser's time zone. */
export function addDays(day: string, days: number): string {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000) + 1;
}

/** A real calendar day: Date.parse rolls "2026-02-31" over to March 3, so it must read back the same. */
function isDay(value: string | null): value is string {
  if (value === null || !DAY.test(value)) return false;
  const time = Date.parse(`${value}T00:00:00Z`);
  return !Number.isNaN(time) && new Date(time).toISOString().slice(0, 10) === value;
}

function monthBounds(month: string): { from: string; to: string } {
  const [year, index] = month.split("-").map(Number);
  const last = new Date(Date.UTC(year, index, 0)).getUTCDate();
  return { from: `${month}-01`, to: `${month}-${String(last).padStart(2, "0")}` };
}

/** The first and last day of a range choice, the last never after today. */
export function rangeOf(choice: RangeChoice, today: string): { from: string; to: string } {
  const clamp = ({ from, to }: { from: string; to: string }) => ({ from, to: to > today ? today : to });

  switch (choice) {
    case "7d":
      return { from: addDays(today, -6), to: today };
    case "30d":
    case "custom":
      return { from: addDays(today, -29), to: today };
    case "90d":
      return { from: addDays(today, -89), to: today };
    case "this-month":
      return clamp(monthBounds(today.slice(0, 7)));
    case "last-month":
      return monthBounds(addDays(`${today.slice(0, 7)}-01`, -1).slice(0, 7));
    default:
      return clamp(monthBounds(choice));
  }
}

/** The last `count` calendar months before the current one, newest first, as YYYY-MM. */
export function pastMonths(today: string, count = 12): string[] {
  const months: string[] = [];
  let cursor = `${today.slice(0, 7)}-01`;

  for (let index = 0; index < count; index++) {
    cursor = addDays(cursor, -1).slice(0, 7) + "-01";
    months.push(cursor.slice(0, 7));
  }

  return months;
}

const PRESETS: readonly string[] = ["7d", "30d", "90d", "this-month", "last-month", "custom"];

/** The report the address asks for; anything malformed falls back to the default. */
export function readSearch(params: URLSearchParams, today: string): ReportSearch {
  const raw = params.get("range") ?? DEFAULT_RANGE;
  const tag = params.get("tag")?.trim() || null;
  const compare = params.get("compare") !== "0";

  if (raw === "custom") {
    const from = params.get("from");
    const to = params.get("to");

    if (isDay(from) && isDay(to) && from <= to) {
      const end = to > today ? today : to;
      const start = from > end ? end : from;

      if (daysBetween(start, end) <= MAX_RANGE_DAYS) {
        return { range: "custom", from: start, to: end, tag, compare };
      }
    }

    return { range: DEFAULT_RANGE, ...rangeOf(DEFAULT_RANGE, today), tag, compare };
  }

  const range = (PRESETS.includes(raw) || MONTH.test(raw) ? raw : DEFAULT_RANGE) as RangeChoice;

  return { range, ...rangeOf(range, today), tag, compare };
}

/** The address of a report: defaults left out, so the plain /reports is the 30-day view. */
/** The address keys the report filters own; any other key (a tab, say) is left alone. */
export const REPORT_KEYS = ["range", "from", "to", "tag", "compare"] as const;

export function writeSearch(
  search: Pick<ReportSearch, "range" | "from" | "to" | "tag" | "compare">,
  others: URLSearchParams = new URLSearchParams(),
): string {
  const params = new URLSearchParams(others);
  for (const key of REPORT_KEYS) params.delete(key);

  if (search.range !== DEFAULT_RANGE) params.set("range", search.range);
  if (search.range === "custom") {
    params.set("from", search.from);
    params.set("to", search.to);
  }
  if (search.tag) params.set("tag", search.tag);
  if (!search.compare) params.set("compare", "0");

  return params.toString();
}

export type Trend = "better" | "worse" | "same";

/**
 * Which way a figure moved against the previous period, read with whether
 * higher is better; null when either side is missing.
 */
export function trendOf(
  current: number | null | undefined,
  previous: number | null | undefined,
  higherIsBetter: boolean,
): Trend | null {
  if (current === null || current === undefined || previous === null || previous === undefined) {
    return null;
  }

  const tolerance = Math.max(Math.abs(previous), Math.abs(current)) * 1e-6;

  if (Math.abs(current - previous) <= tolerance) {
    return "same";
  }

  return current > previous === higherIsBetter ? "better" : "worse";
}

export interface StripCell {
  from: string;
  to: string;
  /** Mean uptime of the days with checks; null when none had any. */
  uptime: number | null;
}

/**
 * At most `max` cells for a strip of daily values: one per day when they
 * fit, otherwise consecutive days grouped evenly.
 */
export function stripCells(dates: string[], values: (number | null)[], max: number): StripCell[] {
  const size = Math.max(1, Math.ceil(dates.length / Math.max(1, max)));
  const cells: StripCell[] = [];

  for (let start = 0; start < dates.length; start += size) {
    const slice = values.slice(start, start + size).filter((value): value is number => value !== null);
    cells.push({
      from: dates[start],
      to: dates[Math.min(start + size, dates.length) - 1],
      uptime: slice.length === 0 ? null : slice.reduce((sum, value) => sum + value, 0) / slice.length,
    });
  }

  return cells;
}

/** 0 for no incidents, then four steps relative to the busiest cell. */
export function heatLevel(count: number, max: number): 0 | 1 | 2 | 3 | 4 {
  if (count <= 0 || max <= 0) return 0;
  return Math.min(4, Math.max(1, Math.ceil((count / max) * 4))) as 1 | 2 | 3 | 4;
}

/** Remaining error budget as a percentage of the whole budget (negative once overspent). */
export function budgetPercent(remaining: number, allowed: number): number {
  if (allowed <= 0) return remaining < 0 ? -100 : 100;
  return (remaining / allowed) * 100;
}
