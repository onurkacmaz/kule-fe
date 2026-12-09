"use client";

import { useFormatter, useTranslations } from "next-intl";
import type * as React from "react";
import { useId } from "react";

import { DatePicker } from "@/components/ui/date-picker";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { addDays, MAX_RANGE_DAYS, pastMonths, type RangeChoice, rangeOf, type ReportSearch } from "@/lib/reports";

const PRESETS = ["7d", "30d", "90d", "this-month", "last-month", "custom"] as const;
const ALL = "__all__";

/**
 * The one row of filters every chart on the page follows: the range of days,
 * the monitors (by tag) and the comparison with the period before.
 */
export function ReportFilters({
  search,
  today,
  tags,
  onChange,
  actions,
}: {
  search: ReportSearch;
  today: string;
  tags: string[];
  onChange: (next: ReportSearch) => void;
  /** Controls at the end of the row, such as an export menu where the page header has no room. */
  actions?: React.ReactNode;
}) {
  const t = useTranslations("reports.filters");
  const format = useFormatter();
  const compareId = useId();
  const fromId = useId();
  const toId = useId();
  const months = pastMonths(today);

  const monthLabel = (month: string) =>
    format.dateTime(new Date(`${month}-15T12:00:00Z`), { month: "long", year: "numeric", timeZone: "UTC" });

  const choose = (range: RangeChoice) => {
    // A custom range starts from the days on screen, so switching to it changes nothing yet.
    const days = range === "custom" ? { from: search.from, to: search.to } : rangeOf(range, today);
    onChange({ ...search, range, ...days });
  };

  const setDay = (edge: "from" | "to", value: string) => {
    if (!value) return;
    let from = edge === "from" ? value : search.from;
    let to = edge === "to" ? value : search.to;
    if (from > to) [from, to] = edge === "from" ? [from, from] : [to, to];
    // Keep within the longest range a report covers, moving the other edge.
    if (edge === "from" && addDays(from, MAX_RANGE_DAYS - 1) < to) to = addDays(from, MAX_RANGE_DAYS - 1);
    if (edge === "to" && addDays(to, -(MAX_RANGE_DAYS - 1)) > from) from = addDays(to, -(MAX_RANGE_DAYS - 1));
    onChange({ ...search, range: "custom", from, to });
  };

  return (
    <div className="flex flex-wrap items-end gap-x-3 gap-y-3 print:hidden">
      <div className="grid gap-1.5">
        <Label className="text-xs text-muted-foreground">{t("range")}</Label>
        <Select value={search.range} onValueChange={(value) => choose(value as RangeChoice)}>
          <SelectTrigger className="w-48" aria-label={t("range")}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              {PRESETS.map((preset) => (
                <SelectItem key={preset} value={preset}>
                  {t(`presets.${preset}`)}
                </SelectItem>
              ))}
            </SelectGroup>
            <SelectSeparator />
            <SelectGroup>
              <SelectLabel>{t("months")}</SelectLabel>
              {months.map((month) => (
                <SelectItem key={month} value={month}>
                  {monthLabel(month)}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
      </div>

      {search.range === "custom" ? (
        <>
          <div className="grid gap-1.5">
            <Label htmlFor={fromId} className="text-xs text-muted-foreground">
              {t("from")}
            </Label>
            <DatePicker
              id={fromId}
              className="w-40"
              value={search.from}
              max={today}
              onChange={(value) => setDay("from", value)}
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor={toId} className="text-xs text-muted-foreground">
              {t("to")}
            </Label>
            <DatePicker
              id={toId}
              className="w-40"
              value={search.to}
              min={search.from}
              max={today}
              onChange={(value) => setDay("to", value)}
            />
          </div>
        </>
      ) : null}

      {tags.length > 0 || search.tag ? (
        <div className="grid gap-1.5">
          <Label className="text-xs text-muted-foreground">{t("tag")}</Label>
          <Select
            value={search.tag ?? ALL}
            onValueChange={(value) => onChange({ ...search, tag: value === ALL ? null : value })}
          >
            <SelectTrigger className="w-48" aria-label={t("tag")}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>{t("allMonitors")}</SelectItem>
              {[...new Set([...tags, ...(search.tag ? [search.tag] : [])])].map((tag) => (
                <SelectItem key={tag} value={tag}>
                  {t("taggedWith", { tag })}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      ) : null}

      <label htmlFor={compareId} className="flex h-9 cursor-pointer items-center gap-2.5 text-sm sm:ml-auto">
        <Switch
          id={compareId}
          checked={search.compare}
          onCheckedChange={(compare) => onChange({ ...search, compare })}
        />
        {t("compare")}
      </label>
      {actions}
    </div>
  );
}
