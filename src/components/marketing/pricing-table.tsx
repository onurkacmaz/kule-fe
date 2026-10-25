"use client";

import { ArrowRightIcon } from "lucide-react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";

import {
  formatPlanPrice,
  monthlyCounterpart,
  PlanFeatures,
  plansForInterval,
  yearlySavings,
} from "@/components/billing/plan-features";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { Plan } from "@/lib/api/types";
import { LEGAL } from "@/lib/config";
import { cn } from "@/lib/utils";

type Interval = "monthly" | "yearly";

/**
 * The plan catalogue for visitors. Every plan starts from sign-up: new accounts
 * begin on the free plan and pick a paid one from the app.
 */
export function PricingTable({ plans, signedIn }: { plans: Plan[]; signedIn: boolean }) {
  const t = useTranslations("marketing.pricing");
  const tb = useTranslations("billing");
  const locale = useLocale();
  const [interval, setBillingInterval] = useState<Interval>("monthly");

  const hasYearly = plans.some((plan) => plan.interval === "yearly");
  const shown = plansForInterval(plans, interval).sort((a, b) => a.price - b.price);
  const savings = yearlySavings(plans);
  const featured = shown.find((plan) => plan.price > 0);
  const href = signedIn ? "/plans" : "/register";
  // While paid plans are off, they are asked for by e-mail from the app's plans page.
  const requestable = LEGAL.email !== "";

  return (
    <div className="grid gap-8">
      {hasYearly ? (
        <Tabs value={interval} onValueChange={(value) => setBillingInterval(value as Interval)} className="mx-auto">
          <TabsList>
            <TabsTrigger value="monthly">{t("monthly")}</TabsTrigger>
            <TabsTrigger value="yearly">
              {t("yearly")}
              {savings > 0 ? (
                <span className="ml-1.5 rounded-sm bg-up/15 px-1 text-[11px] font-semibold text-up">−{savings}%</span>
              ) : null}
            </TabsTrigger>
          </TabsList>
        </Tabs>
      ) : null}

      <div
        className={cn(
          "mx-auto grid w-full gap-6",
          shown.length === 1 && "max-w-md",
          shown.length === 2 && "max-w-4xl md:grid-cols-2",
          shown.length >= 3 && "max-w-6xl md:grid-cols-2 lg:grid-cols-3",
        )}
      >
        {shown.map((plan) => {
          const highlighted = plan.id === featured?.id;
          const name = monthlyCounterpart(plans, plan)?.name ?? plan.name;
          const free = plan.price === 0;
          const comingSoon = plan.coming_soon === true;

          return (
            <section
              key={plan.id}
              aria-labelledby={`pricing-${plan.id}`}
              className={cn(
                "relative flex flex-col gap-6 rounded-2xl border bg-card p-6 shadow-xs sm:p-8",
                highlighted && "border-foreground/30 shadow-lg ring-1 ring-foreground/10",
              )}
            >
              {highlighted ? (
                <span className="absolute -top-3 left-6 rounded-full bg-foreground px-2.5 py-0.5 text-xs font-medium text-background sm:left-8">
                  {comingSoon ? (requestable ? t("earlyAccess") : t("comingSoon")) : t("popular")}
                </span>
              ) : null}
              <div className="grid gap-1.5">
                <h3 id={`pricing-${plan.id}`} className="text-lg font-semibold tracking-tight">
                  {name}
                </h3>
                <p className="text-sm text-muted-foreground">{free ? t("freeTagline") : t("paidTagline")}</p>
              </div>
              <div className="grid gap-1">
                <p className="flex items-baseline gap-1.5">
                  <span className="text-4xl font-semibold tracking-tight tabular-nums">
                    {formatPlanPrice(plan, locale)}
                  </span>
                  {plan.interval !== "lifetime" ? (
                    <span className="text-sm text-muted-foreground">{tb(`per.${plan.interval}`)}</span>
                  ) : null}
                </p>
                <p className="text-xs font-medium text-muted-foreground">
                  {free
                    ? t("free")
                    : comingSoon
                      ? requestable
                        ? t("earlyAccessNote")
                        : t("comingSoonNote")
                      : plan.trial_days > 0
                        ? t("trial", { days: plan.trial_days })
                        : " "}
                </p>
              </div>
              {comingSoon && requestable ? (
                <Button asChild size="lg" variant={highlighted ? "default" : "outline"}>
                  <Link href={href}>
                    {t("requestAccess")}
                    <ArrowRightIcon />
                  </Link>
                </Button>
              ) : comingSoon ? (
                <Button size="lg" variant="outline" disabled>
                  {t("comingSoon")}
                </Button>
              ) : (
                <Button asChild size="lg" variant={highlighted ? "default" : "outline"}>
                  <Link href={href}>
                    {signedIn ? t("choose") : free ? t("start") : plan.trial_days > 0 ? t("startTrial") : t("choose")}
                    <ArrowRightIcon />
                  </Link>
                </Button>
              )}
              <PlanFeatures plan={plan} className="flex-1 border-t pt-6" />
            </section>
          );
        })}
      </div>
    </div>
  );
}
