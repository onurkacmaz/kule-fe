"use client";

import { ArrowUpRightIcon } from "lucide-react";
import Link from "next/link";
import { useFormatter, useTranslations } from "next-intl";

import { useSession } from "@/components/app/session-provider";
import { Popover, PopoverClose, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Skeleton } from "@/components/ui/skeleton";
import type { UsageEntry } from "@/lib/api/types";
import { useMonitoringUsage, useSubscription, useUsage } from "@/lib/queries";
import { cn } from "@/lib/utils";

function share({ current, limit }: { current: number; limit: number }): number {
  return limit <= 0 ? 0 : Math.min(100, (current / limit) * 100);
}

/** A thin allowance bar: neutral until it nears the limit, amber from 80%, red when full. */
function Meter({ value, className }: { value: number; className?: string }) {
  return (
    <span className={cn("block h-1 overflow-hidden rounded-full bg-muted", className)} aria-hidden="true">
      <span
        className={cn(
          "block h-full rounded-full",
          value >= 100 ? "bg-down" : value >= 80 ? "bg-paused" : "bg-foreground/60",
        )}
        style={{ width: `${value}%` }}
      />
    </span>
  );
}

/**
 * What the organization uses of its plan, as in the billing settings but at a
 * glance. It mounts with the popover, so the usage is only fetched when opened.
 */
function PlanUsage() {
  const t = useTranslations("billing.usage");
  const format = useFormatter();
  const usage = useUsage();
  const monitoring = useMonitoringUsage();

  const rows: { key: string; label: string; entry?: UsageEntry }[] = [
    { key: "monitors", label: t("monitors"), entry: usage.data?.monitors },
    { key: "status_pages", label: t("statusPages"), entry: usage.data?.status_pages },
    { key: "users", label: t("members"), entry: usage.data?.users },
  ];

  if (usage.isPending) {
    return (
      // The same heights as the loaded rows (a 16px line, a 6px gap, a 4px bar; then the checks line), so the
      // popover does not jump when the usage arrives.
      <div className="grid gap-3.5 px-4 py-3.5">
        {rows.map((row) => (
          <Skeleton key={row.key} className="h-[26px]" />
        ))}
        <Skeleton className="h-4" />
      </div>
    );
  }

  return (
    <dl className="grid gap-3.5 px-4 py-3.5 text-xs">
      {rows.map(({ key, label, entry }) =>
        entry ? (
          <div key={key} className="grid gap-1.5">
            <div className="flex items-baseline justify-between gap-4">
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="tabular-nums">
                {entry.limit < 0
                  ? t("unlimited", { current: format.number(entry.current) })
                  : t("of", { current: format.number(entry.current), limit: format.number(entry.limit) })}
              </dd>
            </div>
            {entry.limit >= 0 ? <Meter value={share(entry)} /> : null}
          </div>
        ) : null,
      )}
      <div className="flex items-baseline justify-between gap-4">
        <dt className="text-muted-foreground">{t("checks")}</dt>
        <dd className="tabular-nums">{monitoring.data ? format.number(monitoring.data.checks_this_month) : "—"}</dd>
      </div>
    </dl>
  );
}

/**
 * The plan and its monitor allowance, compact for the top bar: "Pro ▬ 8/50".
 * For admins it opens the plan's usage and the way to upgrade or manage it.
 */
export function PlanMeter() {
  const t = useTranslations("shell.plan");
  const { isAdmin } = useSession();
  const subscription = useSubscription();
  const usage = useMonitoringUsage();

  const plan = subscription.data?.plan;
  const monitors = usage.data?.monitors;

  if (!plan || !monitors) {
    return null;
  }

  const unlimited = monitors.limit < 0;
  const isFree = plan.price === 0;
  const summary = unlimited
    ? t("monitorsUnlimited", { current: monitors.current })
    : t("monitors", { current: monitors.current, limit: monitors.limit });

  const content = (
    <>
      <span className="font-medium text-foreground">{plan.name}</span>
      {!unlimited ? <Meter value={share(monitors)} className="hidden w-12 sm:block" /> : null}
      <span className="tabular-nums" aria-hidden="true">
        {unlimited ? monitors.current : `${monitors.current}/${monitors.limit}`}
      </span>
      <span className="sr-only">
        {t("label", { plan: plan.name })}: {summary}
      </span>
    </>
  );

  const className = "flex items-center gap-2 rounded-md px-2 py-1.5 text-xs text-muted-foreground";

  if (!isAdmin) return <span className={className}>{content}</span>;

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          className={cn(
            className,
            "transition-colors outline-none hover:bg-accent hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 data-[state=open]:bg-accent data-[state=open]:text-foreground",
          )}
        >
          {content}
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-72 p-0">
        <p className="border-b px-4 py-3 text-sm font-medium">{t("label", { plan: plan.name })}</p>
        <PlanUsage />
        <PopoverClose asChild>
          <Link
            href={isFree ? "/plans" : "/settings/billing"}
            className="flex items-center justify-between rounded-b-md border-t px-4 py-3 text-sm font-medium transition-colors outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:ring-inset"
          >
            {isFree ? t("upgrade") : t("manage")}
            <ArrowUpRightIcon className="size-4 text-muted-foreground" aria-hidden="true" />
          </Link>
        </PopoverClose>
      </PopoverContent>
    </Popover>
  );
}
