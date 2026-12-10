"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";

import { severity } from "@/components/reports/error-budgets";
import { NoisiestCard, RegionsCard } from "@/components/reports/report-body";
import { ReportCard } from "@/components/reports/report-parts";
import type { ReportFormat } from "@/components/reports/use-report-format";
import type { ReportErrorBudget } from "@/lib/api/types";
import { cn } from "@/lib/utils";

import { useDashboardReport } from "./use-dashboard-report";

const MAX_ROWS = 5;

/** The SLOs closest to running out, each as what is left and a meter of what is used. */
function BudgetsCard({ budgets, fmt }: { budgets: ReportErrorBudget[]; fmt: ReportFormat }) {
  const t = useTranslations("dashboard.budgets");
  const tb = useTranslations("reports.budgets");
  const rows = [...budgets].sort((a, b) => b.used_percentage - a.used_percentage).slice(0, MAX_ROWS);

  return (
    <ReportCard title={t("title")} description={t("description")}>
      <ul className="grid gap-4">
        {rows.map((budget) => {
          const over = budget.remaining_seconds < 0;
          const used = Math.min(100, budget.used_percentage);
          const fill = severity(budget.used_percentage);

          return (
            <li key={budget.monitor_id} className="grid gap-1.5">
              <div className="flex items-baseline justify-between gap-3">
                <Link
                  href={`/monitors/${budget.monitor_id}`}
                  className="truncate rounded-sm text-sm font-medium transition-colors outline-none hover:text-muted-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50"
                >
                  {budget.name}
                </Link>
                <span
                  className={cn(
                    "shrink-0 text-sm tabular-nums",
                    over ? "font-medium text-down" : "text-muted-foreground",
                  )}
                >
                  {over
                    ? tb("over", { time: fmt.duration(-budget.remaining_seconds) })
                    : tb("left", { time: fmt.duration(budget.remaining_seconds) })}
                </span>
              </div>
              <div
                className="h-1.5 overflow-hidden rounded-full"
                style={{ backgroundColor: `color-mix(in oklab, ${fill} 20%, transparent)` }}
                role="meter"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={used}
                aria-label={t("meter", { name: budget.name, target: fmt.uptime(budget.target) })}
              >
                <div className="h-full rounded-full" style={{ width: `${used}%`, backgroundColor: fill }} />
              </div>
            </li>
          );
        })}
      </ul>
    </ReportCard>
  );
}

/**
 * The cards that only say something when there is something to say: error
 * budgets with an SLO set, the monitors that went down most, and regions
 * when checks run from more than one. The row disappears when none applies.
 */
export function DashboardInsights() {
  const { report, fmt } = useDashboardReport();
  const data = report.data;

  if (!data) {
    return null;
  }

  const cards: React.ReactNode[] = [];

  if (data.error_budgets.length > 0) {
    cards.push(<BudgetsCard key="budgets" budgets={data.error_budgets} fmt={fmt} />);
  }
  if (data.noisiest.length > 0) {
    cards.push(
      <NoisiestCard key="noisiest" data={{ ...data, noisiest: data.noisiest.slice(0, MAX_ROWS) }} fmt={fmt} />,
    );
  }
  if (data.regions.length > 1) {
    cards.push(<RegionsCard key="regions" data={data} fmt={fmt} />);
  }

  if (cards.length === 0) {
    return null;
  }

  return (
    <div className={cn("grid gap-6", cards.length === 2 && "lg:grid-cols-2", cards.length === 3 && "xl:grid-cols-3")}>
      {cards}
    </div>
  );
}
