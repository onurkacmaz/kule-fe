"use client";

import { ArrowDownRightIcon, ArrowUpRightIcon, TableIcon } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { isValidElement } from "react";
import type * as React from "react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { Trend } from "@/lib/reports";
import { cn } from "@/lib/utils";

export interface TwinColumn {
  label: string;
  /** The chart's mark for this series, so the table reads like the chart. */
  marker?: { color: string; shape?: "swatch" | "line" | "dashed" };
}

/** A cell with more than its text: a tone square, a share bar, or quiet zeros. */
export interface TwinCell {
  value: React.ReactNode;
  /** A Tailwind background class for a small square before the value (status tones). */
  tone?: string;
  /** 0–1: draws a bar before the value, for ranked lists. */
  share?: number;
  /** Nothing to see (a zero, a missing value): drawn quietly. */
  muted?: boolean;
  /** A bad value worth reading first, such as an overspent budget. */
  alert?: boolean;
}

export type TwinValue = React.ReactNode | TwinCell;

export interface TwinTable {
  columns: (string | TwinColumn)[];
  rows: TwinValue[][];
  /** Columns after the first hold numbers: right-aligned, tabular. */
  numeric?: boolean;
  /** Totals under the rows. */
  footer?: TwinValue[];
}

/**
 * A card holding one chart: its title, an optional legend, the chart and the
 * same figures as a table behind a disclosure, so no value is only in a
 * tooltip or only in a color.
 */
export function ReportCard({
  title,
  description,
  action,
  legend,
  table,
  className,
  children,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  action?: React.ReactNode;
  legend?: React.ReactNode;
  table?: TwinTable;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <Card className={cn("break-inside-avoid gap-4", className)}>
      <CardHeader className="max-sm:has-data-[slot=card-action]:grid-cols-1">
        <CardTitle>{title}</CardTitle>
        {description ? <CardDescription>{description}</CardDescription> : null}
        {action ? (
          <CardAction className="max-sm:col-start-1 max-sm:row-span-1 max-sm:row-start-3 max-sm:mt-2 max-sm:justify-self-start">
            {action}
          </CardAction>
        ) : null}
      </CardHeader>
      <CardContent className="grid min-w-0 gap-3">
        {legend}
        {children}
        {table && table.rows.length > 0 ? <TableTwin table={table} title={title} description={description} /> : null}
      </CardContent>
    </Card>
  );
}

/**
 * The chart's figures as a table, in a dialog: opening it never changes the
 * card's height, and the table keeps the chart's marks and tones.
 */
export function TableTwin({
  table,
  title,
  description,
}: {
  table: TwinTable;
  title: React.ReactNode;
  description?: React.ReactNode;
}) {
  const t = useTranslations("reports.table");
  const align = (index: number) => index > 0 && table.numeric && "text-right";

  return (
    <Dialog>
      <DialogTrigger className="flex w-fit cursor-pointer items-center gap-1.5 rounded-sm text-xs text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 print:hidden">
        <TableIcon className="size-3.5" aria-hidden />
        {t("show")}
      </DialogTrigger>
      <DialogContent
        className={cn("gap-5 p-0 sm:max-w-lg", table.columns.length > 3 && "sm:max-w-2xl")}
        onOpenAutoFocus={(event) => event.preventDefault()}
      >
        <DialogHeader className="px-6 pt-6">
          <DialogTitle>{title}</DialogTitle>
          {description ? <DialogDescription>{description}</DialogDescription> : null}
        </DialogHeader>
        <div className="mx-6 mb-6 max-h-[min(34rem,70dvh)] overflow-auto">
          <table className="w-full caption-bottom border-separate border-spacing-0 text-sm">
            <thead className="sticky top-0 z-10 bg-background">
              <tr>
                {table.columns.map((column, index) => {
                  const { label, marker } = typeof column === "string" ? { label: column, marker: undefined } : column;

                  return (
                    <th
                      key={label}
                      scope="col"
                      className={cn(
                        "border-b py-2.5 text-left text-xs font-normal whitespace-nowrap text-muted-foreground",
                        index > 0 && "pl-6",
                        align(index),
                      )}
                    >
                      <span className="inline-flex items-center gap-1.5">
                        {marker ? <Mark {...marker} /> : null}
                        {label}
                      </span>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {table.rows.map((row, rowIndex) => (
                <tr key={rowIndex} className="transition-colors hover:bg-muted/40">
                  {row.map((value, index) => (
                    <Cell key={index} value={value} index={index} numeric={table.numeric} />
                  ))}
                </tr>
              ))}
            </tbody>
            {table.footer ? (
              <tfoot className="sticky bottom-0 bg-background">
                <tr>
                  {table.footer.map((value, index) => (
                    <Cell key={index} value={value} index={index} numeric={table.numeric} footer />
                  ))}
                </tr>
              </tfoot>
            ) : null}
          </table>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function isCell(value: TwinValue): value is TwinCell {
  return typeof value === "object" && value !== null && "value" in value && !isValidElement(value);
}

function Cell({
  value,
  index,
  numeric,
  footer = false,
}: {
  value: TwinValue;
  index: number;
  numeric?: boolean;
  footer?: boolean;
}) {
  const cell = isCell(value) ? value : { value };
  const right = index > 0 && numeric;

  return (
    <td
      className={cn(
        "py-2.5 align-middle whitespace-nowrap",
        footer ? "border-t font-medium" : "border-b border-border/50",
        index === 0 ? "pr-2" : "pl-6",
        right && "text-right tabular-nums",
        cell.muted && "text-muted-foreground",
        cell.alert && "text-down",
      )}
    >
      <span className={cn("inline-flex items-center gap-2", right && "justify-end")}>
        {cell.share !== undefined ? (
          <span className="h-1.5 w-16 overflow-hidden rounded-full bg-muted" aria-hidden>
            <span
              className={cn("block h-full rounded-full", cell.alert ? "bg-down" : "bg-series-2")}
              style={{ width: `${Math.max(4, Math.min(1, cell.share) * 100)}%` }}
            />
          </span>
        ) : null}
        {cell.tone ? <span className={cn("size-2 shrink-0 rounded-[2px]", cell.tone)} aria-hidden /> : null}
        <span className={cn(right && "min-w-[4ch]", cell.share !== undefined && "min-w-[8ch]")}>{cell.value}</span>
      </span>
    </td>
  );
}

/** The dash of a chart's reference lines, shared with their legend mark so both read the same. */
export const TARGET_DASH = "4 3";

function Mark({ color, shape = "swatch" }: { color: string; shape?: "swatch" | "line" | "dashed" }) {
  if (shape === "swatch") {
    return <span className="size-2.5 shrink-0 rounded-[2px]" style={{ backgroundColor: color }} aria-hidden />;
  }

  // An SVG stroke, not a CSS dashed border: a 14px border renders its dashes as a solid bar.
  return (
    <svg className="h-2 w-4 shrink-0" viewBox="0 0 16 8" aria-hidden>
      <line
        x1="1"
        y1="4"
        x2="15"
        y2="4"
        stroke={color}
        strokeWidth="2"
        strokeLinecap={shape === "dashed" ? "butt" : "round"}
        strokeDasharray={shape === "dashed" ? TARGET_DASH : undefined}
      />
    </svg>
  );
}

/** One legend entry: a swatch (fills), a short line (lines) or a dashed line (references). */
export function LegendItem({
  color,
  shape = "swatch",
  children,
}: {
  color: string;
  shape?: "swatch" | "line" | "dashed";
  children: React.ReactNode;
}) {
  return (
    <li className="flex items-center gap-1.5">
      <Mark color={color} shape={shape} />
      {children}
    </li>
  );
}

export function Legend({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <ul className={cn("flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground", className)}>
      {children}
    </ul>
  );
}

/**
 * The change of a figure against the previous period. Its color says whether
 * the change is good, with an arrow and words alongside, never color alone.
 */
export function Delta({ text, trend, against }: { text: string | null; trend: Trend | null; against?: string }) {
  const t = useTranslations("reports.kpi");

  if (trend === null || text === null) {
    return null;
  }

  if (trend === "same") {
    return <p className="text-xs text-muted-foreground">{t("same")}</p>;
  }

  const Icon = text.startsWith("−") ? ArrowDownRightIcon : ArrowUpRightIcon;

  return (
    <p className={cn("flex items-center gap-1 text-xs", trend === "better" ? "text-up" : "text-down")} title={against}>
      <Icon className="size-3.5 shrink-0" aria-hidden />
      <span className="tabular-nums">{text}</span>
      <span className="sr-only">{t(trend)}</span>
    </p>
  );
}

/** A figure in the row under the hero: label, value and its change. */
export function StatTile({
  label,
  value,
  delta,
  className,
}: {
  label: string;
  value: string;
  delta?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("grid content-start gap-1 bg-background px-5 py-4", className)}>
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="text-2xl font-semibold tracking-[-0.02em]">{value}</p>
      {delta}
    </div>
  );
}

export interface RankedItem {
  key: string;
  label: React.ReactNode;
  /** Muted text under the label: a note, never a second bar value. */
  note?: React.ReactNode;
  value: number;
  display: string;
  href?: string;
}

/**
 * Horizontal bars ranked by value, one color, the value at the tip of each.
 * Rows with a link open what they stand for.
 */
export function RankedBars({ items, label }: { items: RankedItem[]; label: string }) {
  const max = Math.max(1, ...items.map((item) => item.value));

  return (
    <ul className="-mx-2 grid gap-0.5" aria-label={label}>
      {items.map((item) => {
        const content = (
          <>
            <span className="grid min-w-0 gap-0.5">
              <span className="truncate text-sm">{item.label}</span>
              {item.note ? <span className="truncate text-xs text-muted-foreground">{item.note}</span> : null}
            </span>
            <span className="flex min-w-0 items-center gap-2">
              <span
                className="h-2 min-w-[3px] shrink-0 rounded-r-[4px] bg-series-2"
                // The longest bar leaves room for its value at the tip.
                style={{ width: `calc((100% - 5rem) * ${item.value / max})` }}
                aria-hidden
              />
              <span className="text-sm font-medium tabular-nums">{item.display}</span>
            </span>
          </>
        );
        const row = "grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] items-center gap-3 rounded-md px-2 py-1.5";

        return (
          <li key={item.key}>
            {item.href ? (
              <Link
                href={item.href}
                className={cn(
                  row,
                  "transition-colors outline-none hover:bg-muted/60 focus-visible:ring-[3px] focus-visible:ring-ring/50",
                )}
              >
                {content}
              </Link>
            ) : (
              <div className={row}>{content}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/** The quiet line a card shows instead of an empty chart. */
export function EmptyLine({ children }: { children: React.ReactNode }) {
  return <p className="py-6 text-center text-sm text-muted-foreground">{children}</p>;
}
