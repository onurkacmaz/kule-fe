"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";

import { useSession } from "@/components/app/session-provider";
import { useMonitoringUsage, useSubscription } from "@/lib/queries";
import { cn } from "@/lib/utils";

/**
 * The plan and its monitor allowance, compact for the top bar: "Pro ▬ 8/50".
 * For admins it is the way to upgrade or manage the plan.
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
  const percentage = unlimited || monitors.limit === 0 ? 0 : Math.min(100, (monitors.current / monitors.limit) * 100);
  const isFree = plan.price === 0;
  const summary = unlimited
    ? t("monitorsUnlimited", { current: monitors.current })
    : t("monitors", { current: monitors.current, limit: monitors.limit });

  const content = (
    <>
      <span className="font-medium text-foreground">{plan.name}</span>
      {!unlimited ? (
        <span className="hidden h-1 w-12 overflow-hidden rounded-full bg-muted sm:block" aria-hidden="true">
          <span
            className={cn(
              "block h-full rounded-full",
              percentage >= 100 ? "bg-down" : percentage >= 80 ? "bg-paused" : "bg-foreground/60",
            )}
            style={{ width: `${percentage}%` }}
          />
        </span>
      ) : null}
      <span className="tabular-nums" aria-hidden="true">
        {unlimited ? monitors.current : `${monitors.current}/${monitors.limit}`}
      </span>
      <span className="sr-only">
        {t("label", { plan: plan.name })}: {summary}
      </span>
    </>
  );

  const className = "flex items-center gap-2 rounded-md px-2 py-1.5 text-xs text-muted-foreground";

  return isAdmin ? (
    <Link
      href={isFree ? "/plans" : "/settings/billing"}
      title={isFree ? t("upgrade") : t("manage")}
      className={cn(
        className,
        "transition-colors outline-none hover:bg-accent hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50",
      )}
    >
      {content}
    </Link>
  ) : (
    <span className={className}>{content}</span>
  );
}
