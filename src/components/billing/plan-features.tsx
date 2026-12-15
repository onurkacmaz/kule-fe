"use client";

import { CheckIcon, MinusIcon } from "lucide-react";
import { useTranslations } from "next-intl";

import type { Plan } from "@/lib/api/types";
import { cn } from "@/lib/utils";

/** "$29" or "29 ₺"; prices are in minor units. */
export function formatPlanPrice(plan: Pick<Plan, "price" | "currency">, locale: string): string {
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency: plan.currency,
    minimumFractionDigits: plan.price % 100 === 0 ? 0 : 2,
  }).format(plan.price / 100);
}

/** Plans that differ only by billing interval have the same limits and features. */
export function samePackage(a: Plan, b: Plan): boolean {
  const limits = (plan: Plan) => JSON.stringify(Object.entries(plan.limits).sort());
  const features = (plan: Plan) => JSON.stringify([...plan.features].sort());
  return limits(a) === limits(b) && features(a) === features(b);
}

/** Plans listed for a billing interval; free and lifetime plans show under both. */
export function plansForInterval(plans: Plan[], interval: "monthly" | "yearly"): Plan[] {
  return plans.filter((plan) => plan.price === 0 || plan.interval === interval || plan.interval === "lifetime");
}

/** The monthly plan a yearly one bills for, so both show the same name. */
export function monthlyCounterpart(plans: Plan[], plan: Plan): Plan | undefined {
  return plan.interval === "yearly"
    ? plans.find((other) => other.interval === "monthly" && samePackage(other, plan))
    : undefined;
}

/** The largest saving, in percent, of paying yearly instead of monthly. */
export function yearlySavings(plans: Plan[]): number {
  const pairs = plans
    .filter((plan) => plan.interval === "yearly")
    .map((plan) => [plan, monthlyCounterpart(plans, plan)] as const)
    .filter((pair): pair is readonly [Plan, Plan] => pair[1] !== undefined && pair[1].price > 0);
  if (pairs.length === 0) return 0;
  return Math.max(...pairs.map(([yearly, monthly]) => Math.round((1 - yearly.price / (monthly.price * 12)) * 100)));
}

export function PlanFeatures({ plan, className }: { plan: Plan; className?: string }) {
  const t = useTranslations("billing.features");
  const time = useTranslations("common.time");
  const limit = (key: string) => plan.limits[key] ?? 0;
  const unlimited = (key: string) => limit(key) < 0;
  const interval = limit("min_interval_seconds");

  const rows: { label: string; included: boolean }[] = [
    {
      label: unlimited("monitors") ? t("monitorsUnlimited") : t("monitors", { count: limit("monitors") }),
      included: true,
    },
    {
      label: unlimited("status_pages") ? t("statusPagesUnlimited") : t("statusPages", { count: limit("status_pages") }),
      included: true,
    },
    {
      label: t("interval", {
        interval:
          interval % 60 === 0 ? time("minutes", { count: interval / 60 }) : time("seconds", { count: interval }),
      }),
      included: true,
    },
    { label: t("retention", { count: limit("check_retention_days") }), included: true },
    {
      label: unlimited("users") ? t("membersUnlimited") : t("members", { count: limit("users") }),
      included: true,
    },
    { label: t("heartbeat"), included: plan.features.includes("heartbeat-monitors") },
    { label: t("branding"), included: plan.features.includes("status-page-branding") },
    { label: t("customDomain"), included: plan.features.includes("status-page-custom-domain") },
    { label: t("mcp"), included: plan.features.includes("mcp-access") },
    { label: t("prioritySupport"), included: plan.features.includes("priority-support") },
  ];

  return (
    <ul className={cn("grid gap-2.5 text-sm", className)}>
      {rows.map((row) => (
        <li key={row.label} className={cn("flex items-start gap-2.5", !row.included && "text-muted-foreground")}>
          {row.included ? (
            <CheckIcon className="mt-0.5 size-4 shrink-0 text-up" aria-hidden="true" />
          ) : (
            <MinusIcon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          )}
          <span>
            {row.label}
            {row.included ? null : <span className="sr-only"> ({t("notIncluded")})</span>}
          </span>
        </li>
      ))}
    </ul>
  );
}
