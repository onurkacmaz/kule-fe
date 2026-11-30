"use client";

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
import { pillButton } from "@/components/frame";
import { Button } from "@/components/ui/button";
import type { Plan } from "@/lib/api/types";
import { cn } from "@/lib/utils";

type Interval = "monthly" | "yearly";

/** The quieter action for the plans that are not highlighted: a tonal pill, not an outline. */
const quietPill = "h-10 rounded-full bg-muted px-5 text-foreground shadow-none hover:bg-foreground/10";

/**
 * The plan catalogue for visitors, drawn as columns of the marketing frame. Every
 * plan starts from sign-up: new accounts begin on the free plan and pick a paid
 * one from the app. Each column is a subgrid row span, so names, prices, buttons
 * and feature lists line up across columns whatever their length. `contactEmail`
 * comes from the server (CONTACT_EMAIL): paid plans can be asked for by e-mail.
 */
export function PricingTable({
  plans,
  signedIn,
  contactEmail,
}: {
  plans: Plan[];
  signedIn: boolean;
  contactEmail: string;
}) {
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
  const requestable = contactEmail !== "";

  return (
    <div className="border-t">
      {hasYearly ? (
        <div className="flex px-5 py-4 sm:px-10" role="radiogroup" aria-label={t("interval")}>
          <div className="inline-flex rounded-full bg-muted p-1">
            {(["monthly", "yearly"] as const).map((option) => (
              <button
                key={option}
                type="button"
                role="radio"
                aria-checked={interval === option}
                onClick={() => setBillingInterval(option)}
                className={cn(
                  "inline-flex h-8 items-center gap-1.5 rounded-full px-4 text-sm font-medium text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50",
                  interval === option && "bg-background text-foreground",
                )}
              >
                {t(option)}
                {option === "yearly" && savings > 0 ? (
                  <span className="text-xs text-muted-foreground tabular-nums">−{savings}%</span>
                ) : null}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      <div
        className={cn(
          "grid gap-px bg-border bg-clip-padding",
          hasYearly && "border-t",
          shown.length === 2 && "md:grid-cols-2",
          shown.length >= 3 && "lg:grid-cols-3",
        )}
      >
        {shown.map((plan) => {
          const highlighted = plan.id === featured?.id;
          const name = monthlyCounterpart(plans, plan)?.name ?? plan.name;
          const free = plan.price === 0;
          const comingSoon = plan.coming_soon === true;
          const buttonClass = highlighted ? pillButton : quietPill;

          return (
            <section
              key={plan.id}
              aria-labelledby={`pricing-${plan.id}`}
              className={cn(
                "row-span-4 grid grid-rows-subgrid gap-6 p-6 sm:p-8",
                highlighted ? "bg-[color-mix(in_oklab,var(--background)_96%,var(--foreground))]" : "bg-background",
              )}
            >
              <div className="grid content-start gap-1.5">
                <h3
                  id={`pricing-${plan.id}`}
                  className="flex items-baseline gap-2.5 text-lg font-semibold tracking-tight"
                >
                  {name}
                  {highlighted ? (
                    <span className="text-xs font-normal text-muted-foreground">
                      {comingSoon ? (requestable ? t("earlyAccess") : t("comingSoon")) : t("popular")}
                    </span>
                  ) : null}
                </h3>
                <p className="text-sm text-muted-foreground">{free ? t("freeTagline") : t("paidTagline")}</p>
              </div>
              <div className="grid content-start gap-1">
                <p className="flex items-baseline gap-1.5">
                  <span className="text-4xl font-semibold tracking-[-0.03em] tabular-nums">
                    {formatPlanPrice(plan, locale)}
                  </span>
                  {plan.interval !== "lifetime" ? (
                    <span className="text-sm text-muted-foreground">{tb(`per.${plan.interval}`)}</span>
                  ) : null}
                </p>
                <p className="min-h-4 text-xs text-muted-foreground">
                  {free
                    ? t("free")
                    : comingSoon
                      ? requestable
                        ? t("earlyAccessNote")
                        : t("comingSoonNote")
                      : plan.trial_days > 0
                        ? t("trial", { days: plan.trial_days })
                        : null}
                </p>
              </div>
              <div>
                {comingSoon && requestable ? (
                  <Button asChild size="lg" className={buttonClass}>
                    <Link href={href}>{t("requestAccess")}</Link>
                  </Button>
                ) : comingSoon ? (
                  <Button size="lg" disabled className={quietPill}>
                    {t("comingSoon")}
                  </Button>
                ) : (
                  <Button asChild size="lg" className={buttonClass}>
                    <Link href={href}>
                      {signedIn ? t("choose") : free ? t("start") : plan.trial_days > 0 ? t("startTrial") : t("choose")}
                    </Link>
                  </Button>
                )}
              </div>
              <PlanFeatures plan={plan} className="content-start border-t pt-6 [&_.text-up]:text-foreground" />
            </section>
          );
        })}
      </div>
    </div>
  );
}
