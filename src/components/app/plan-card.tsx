"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";

import { useSession } from "@/components/app/session-provider";
import { Progress } from "@/components/ui/progress";
import { useMonitoringUsage, useSubscription } from "@/lib/queries";
import { cn } from "@/lib/utils";

export function PlanCard({ onNavigate }: { onNavigate?: () => void }) {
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

  return (
    <div className="grid gap-2 rounded-md border border-sidebar-border bg-background/60 p-3 dark:bg-background/20">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium">{t("label", { plan: plan.name })}</span>
        {isAdmin ? (
          <Link
            href={isFree ? "/plans" : "/settings/billing"}
            onClick={onNavigate}
            className="text-xs text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
          >
            {isFree ? t("upgrade") : t("manage")}
          </Link>
        ) : null}
      </div>
      {!unlimited ? (
        <Progress
          value={percentage}
          className="h-1.5"
          indicatorClassName={cn(percentage >= 100 ? "bg-down" : percentage >= 80 ? "bg-paused" : "bg-primary")}
          aria-label={t("monitors", { current: monitors.current, limit: monitors.limit })}
        />
      ) : null}
      <span className="text-xs text-muted-foreground tabular-nums">
        {unlimited
          ? t("monitorsUnlimited", { current: monitors.current })
          : t("monitors", { current: monitors.current, limit: monitors.limit })}
      </span>
    </div>
  );
}
