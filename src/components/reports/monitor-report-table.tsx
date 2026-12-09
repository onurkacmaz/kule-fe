"use client";

import { ArrowDownIcon, ArrowUpIcon } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";

import { UptimeBars } from "@/components/monitors/uptime-bars";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { ReportMonitorRow } from "@/lib/api/types";
import { stripCells } from "@/lib/reports";
import { cn } from "@/lib/utils";

import { Legend, LegendItem } from "./report-parts";
import type { ReportFormat } from "./use-report-format";

type SortKey =
  "name" | "uptime_percentage" | "incidents" | "downtime_seconds" | "mtta_seconds" | "mttr_seconds" | "p95_ms";

/** Past this many days the strip groups days, so a bar never gets thinner than a hairline. */
const MAX_BARS = 90;

function compare(a: ReportMonitorRow, b: ReportMonitorRow, key: SortKey): number {
  if (key === "name") return a.name.localeCompare(b.name);

  const left = a[key];
  const right = b[key];

  // Missing figures sink to the bottom whichever way the column is sorted.
  if (left === null && right === null) return 0;
  if (left === null) return 1;
  if (right === null) return -1;
  return left - right;
}

export function MonitorReportTable({
  rows,
  dates,
  timeZone,
  fmt,
}: {
  rows: ReportMonitorRow[];
  dates: string[];
  timeZone: string;
  fmt: ReportFormat;
}) {
  const t = useTranslations("reports");
  const [sort, setSort] = useState<{ key: SortKey; descending: boolean }>({ key: "name", descending: false });

  const sorted = useMemo(() => {
    const list = [...rows].sort((a, b) => compare(a, b, sort.key));
    if (!sort.descending) return list;
    // Reverse the present values only: rows without a figure stay last.
    const present = list.filter((row) => sort.key === "name" || row[sort.key] !== null).reverse();
    return [...present, ...list.filter((row) => sort.key !== "name" && row[sort.key] === null)];
  }, [rows, sort]);

  const toggle = (key: SortKey) =>
    setSort((current) =>
      current.key === key
        ? { key, descending: !current.descending }
        : // Problems first: most downtime, lowest uptime.
          { key, descending: key !== "name" && key !== "uptime_percentage" },
    );

  const header = (key: SortKey, label: string, className?: string) => {
    const active = sort.key === key;
    const Icon = sort.descending ? ArrowDownIcon : ArrowUpIcon;

    return (
      <TableHead
        className={cn(key !== "name" && "text-right", className)}
        aria-sort={active ? (sort.descending ? "descending" : "ascending") : "none"}
      >
        <button
          type="button"
          onClick={() => toggle(key)}
          className={cn(
            "inline-flex items-center gap-1 rounded-sm font-medium transition-colors outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 print:pointer-events-none",
            active ? "text-foreground" : "text-muted-foreground",
            key !== "name" && "flex-row-reverse",
          )}
          aria-label={t("monitors.sort", { column: label })}
        >
          {label}
          <Icon className={cn("size-3.5", active ? "opacity-100" : "opacity-0")} aria-hidden />
        </button>
      </TableHead>
    );
  };

  return (
    <Card className="break-inside-avoid gap-0 overflow-hidden py-0">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 pt-5 pb-3">
        <h2 className="leading-none font-semibold">{t("monitors.title")}</h2>
        <Legend>
          <LegendItem color="var(--up)">{t("monitors.legend.great")}</LegendItem>
          <LegendItem color="color-mix(in oklab, var(--up) 60%, transparent)">{t("monitors.legend.good")}</LegendItem>
          <LegendItem color="var(--paused)">{t("monitors.legend.fair")}</LegendItem>
          <LegendItem color="var(--down)">{t("monitors.legend.poor")}</LegendItem>
          <LegendItem color="var(--muted)">{t("monitors.legend.none")}</LegendItem>
        </Legend>
      </div>
      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            {header("name", t("columns.monitor"), "w-[28%] pl-4")}
            <TableHead className="hidden md:table-cell">{t("monitors.daily")}</TableHead>
            {header("uptime_percentage", t("columns.uptime"))}
            {header("incidents", t("columns.incidents"), "hidden sm:table-cell")}
            {header("downtime_seconds", t("columns.downtime"), "hidden md:table-cell")}
            {header("mtta_seconds", t("columns.mtta"), "hidden xl:table-cell")}
            {header("mttr_seconds", t("columns.mttr"), "hidden lg:table-cell")}
            {header("p95_ms", t("columns.p95"), "hidden lg:table-cell")}
            <TableHead className="pr-4 text-right">{t("columns.slo")}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {sorted.map((row) => {
            const cells = stripCells(dates, row.daily, MAX_BARS);

            return (
              <TableRow key={row.monitor_id}>
                <TableCell className="max-w-0 pl-4">
                  {row.deleted ? (
                    <span className="block truncate font-medium text-muted-foreground">
                      {row.name} <span className="font-normal">· {t("monitors.deleted")}</span>
                    </span>
                  ) : (
                    <Link
                      href={`/monitors/${row.monitor_id}`}
                      className="block truncate rounded-sm font-medium transition-colors outline-none hover:text-muted-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50"
                    >
                      {row.name}
                    </Link>
                  )}
                  {row.target ? (
                    <span className="block truncate font-mono text-xs text-muted-foreground">{row.target}</span>
                  ) : null}
                </TableCell>
                <TableCell className="hidden md:table-cell">
                  <UptimeBars
                    days={cells.map((cell) => ({ date: cell.from, uptime_percentage: cell.uptime }))}
                    count={cells.length}
                    className="h-5 w-40 lg:w-52"
                    barClassName="rounded-[1px]"
                    timeZone={timeZone}
                  />
                </TableCell>
                <TableCell className="text-right tabular-nums">{fmt.uptime(row.uptime_percentage)}</TableCell>
                <TableCell className="hidden text-right tabular-nums sm:table-cell">
                  {fmt.count(row.incidents)}
                </TableCell>
                <TableCell className="hidden text-right tabular-nums md:table-cell">
                  {fmt.duration(row.downtime_seconds)}
                </TableCell>
                <TableCell className="hidden text-right tabular-nums xl:table-cell">
                  {fmt.duration(row.mtta_seconds)}
                </TableCell>
                <TableCell className="hidden text-right tabular-nums lg:table-cell">
                  {fmt.duration(row.mttr_seconds)}
                </TableCell>
                <TableCell className="hidden text-right tabular-nums lg:table-cell">{fmt.ms(row.p95_ms)}</TableCell>
                <TableCell className="pr-4 text-right">
                  {row.slo_target === null ? (
                    <span className="text-muted-foreground">—</span>
                  ) : (
                    <span className={row.slo_met ? "text-up" : "font-medium text-down"}>
                      {row.slo_met ? t("met", { target: row.slo_target }) : t("missed", { target: row.slo_target })}
                    </span>
                  )}
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </Card>
  );
}
