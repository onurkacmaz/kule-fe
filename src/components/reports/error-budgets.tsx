"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";

import type { ReportErrorBudget } from "@/lib/api/types";
import { cn } from "@/lib/utils";

import { BudgetSpark } from "./report-charts";
import { EmptyLine, Legend, LegendItem, ReportCard } from "./report-parts";
import type { ReportFormat } from "./use-report-format";

/** The meter's fill carries severity: calm under 75% used, a warning up to 100%, then over. */
export function severity(used: number): string {
  if (used >= 100) return "var(--down)";
  if (used >= 75) return "var(--degraded)";
  return "var(--series-2)";
}

/** One small chart per SLO: how much of the range's budget is left, and how it went. */
export function ErrorBudgets({ budgets, fmt }: { budgets: ReportErrorBudget[]; fmt: ReportFormat }) {
  const t = useTranslations("reports.budgets");
  const tc = useTranslations("reports.columns");
  const tt = useTranslations("reports.table");

  return (
    <ReportCard
      title={t("title")}
      description={t("description")}
      legend={
        budgets.length > 0 ? (
          <Legend>
            <LegendItem color="var(--series-2)" shape="line">
              {t("remaining")}
            </LegendItem>
            <LegendItem color="var(--muted-foreground)" shape="dashed">
              {t("even")}
            </LegendItem>
          </Legend>
        ) : null
      }
      table={{
        columns: [tc("monitor"), tc("slo"), tt("used"), t("remaining")],
        numeric: true,
        rows: budgets.map((budget) => [
          budget.name,
          { value: fmt.uptime(budget.target), muted: true },
          {
            value: fmt.percent(budget.used_percentage, 0),
            share: Math.min(100, budget.used_percentage) / 100,
            alert: budget.used_percentage > 100,
          },
          {
            value: fmt.signed(budget.remaining_seconds, "duration").replace(/^\+/, ""),
            alert: budget.remaining_seconds < 0,
          },
        ]),
      }}
    >
      {budgets.length === 0 ? (
        <EmptyLine>{t("none")}</EmptyLine>
      ) : (
        <ul className={cn("grid gap-x-8 gap-y-6", columnsFor(budgets.length))}>
          {budgets.map((budget) => {
            const over = budget.remaining_seconds < 0;
            const fill = severity(budget.used_percentage);

            return (
              <li key={budget.monitor_id} className="grid min-w-0 content-start gap-2">
                <div className="flex items-baseline justify-between gap-3">
                  <Link
                    href={`/monitors/${budget.monitor_id}`}
                    className="truncate rounded-sm text-sm font-medium transition-colors outline-none hover:text-muted-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50"
                  >
                    {budget.name}
                  </Link>
                  <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                    {fmt.uptime(budget.target)}
                  </span>
                </div>
                <p className={cn("text-xl font-semibold tracking-[-0.02em]", over && "text-down")}>
                  {over
                    ? t("over", { time: fmt.duration(-budget.remaining_seconds) })
                    : t("left", { time: fmt.duration(budget.remaining_seconds) })}
                </p>
                <div
                  className="h-1.5 overflow-hidden rounded-full"
                  style={{ backgroundColor: `color-mix(in oklab, ${fill} 20%, transparent)` }}
                  role="meter"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={Math.min(100, budget.used_percentage)}
                  aria-label={budget.name}
                >
                  <div
                    className="h-full rounded-full"
                    style={{ width: `${Math.min(100, budget.used_percentage)}%`, backgroundColor: fill }}
                  />
                </div>
                <p className="text-xs text-muted-foreground">
                  {t("used", {
                    percent: fmt.percent(budget.used_percentage, 0),
                    time: fmt.duration(budget.allowed_seconds),
                  })}
                </p>
                <BudgetSpark budget={budget} fmt={fmt} />
              </li>
            );
          })}
        </ul>
      )}
    </ReportCard>
  );
}

/** As many columns as budgets, up to three, so no row is left with an empty slot (four make two by two). */
function columnsFor(count: number): string {
  if (count <= 1) return "";
  if (count === 2 || count === 4) return "sm:grid-cols-2";
  return "sm:grid-cols-2 xl:grid-cols-3";
}
