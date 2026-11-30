"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { MailIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Script from "next/script";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";

import { useSession } from "@/components/app/session-provider";
import {
  formatPlanPrice,
  monthlyCounterpart,
  PlanFeatures,
  plansForInterval,
  yearlySavings,
} from "@/components/billing/plan-features";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { PageHeader } from "@/components/page-header";
import { QueryError } from "@/components/query-error";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { api } from "@/lib/api/client";
import { ApiError } from "@/lib/api/errors";
import type { Envelope, Plan, PlanChangePreview } from "@/lib/api/types";
import { paidPlanChange, type PaidPlanChange } from "@/lib/plan-change";
import { planRequestHref } from "@/lib/plan-request";
import { keys, useMonitoringUsage, usePlanChangePreview, usePlans, useSubscription } from "@/lib/queries";
import { toastError } from "@/lib/toast-error";
import { isTransactionId, type PaddleEnvironment } from "@/lib/paddle";
import { checkoutSuccessUrl, initializePaddle, onPaddleEvent, PADDLE_JS_URL } from "@/lib/paddle-js";
import { cn } from "@/lib/utils";

type Interval = "monthly" | "yearly";

interface Checkout {
  session_id: string;
  checkout_url: string;
  /** checkout: pay on the payment provider's page; activated: switched at once; scheduled: free plan at the end of the paid period. */
  action?: "checkout" | "activated" | "scheduled";
}

/**
 * With Paddle, the checkout opens over this page: Paddle.js is loaded ahead
 * and opens the transaction the API answers with. Without it (Stripe, or
 * Paddle.js not loaded), the browser goes to the checkout's address.
 */
export function PlansView({
  paddle = null,
  contactEmail,
}: {
  paddle?: { token: string; environment: PaddleEnvironment } | null;
  /** Where paid plans are asked for while they cannot be bought (CONTACT_EMAIL); empty for none. */
  contactEmail: string;
}) {
  const t = useTranslations("billing");
  const tc = useTranslations("common");
  const locale = useLocale();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { isAdmin, organization } = useSession();
  const plans = usePlans();
  const subscription = useSubscription();
  const usage = useMonitoringUsage();
  const currentPlan = subscription.data?.plan ?? null;
  const [interval, setBillingInterval] = useState<Interval>(currentPlan?.interval === "yearly" ? "yearly" : "monthly");
  const [downgrade, setDowngrade] = useState<Plan | null>(null);
  /** A paid plan the current paid subscription moves to: the card on file is charged without a checkout page. */
  const [paidChange, setPaidChange] = useState<{ plan: Plan; kind: Exclude<PaidPlanChange, null> } | null>(null);
  const [paddleReady, setPaddleReady] = useState(false);

  const preparePaddle = () => {
    if (paddle && window.Paddle) {
      initializePaddle(window.Paddle, paddle);
      setPaddleReady(true);
    }
  };

  /** Open the Paddle checkout of the transaction here, and tell whether it could. */
  const openPaddleCheckout = (transactionId: string): boolean => {
    if (!paddleReady || !window.Paddle) {
      return false;
    }

    // Closing the checkout leaves the customer on this page.
    onPaddleEvent(null);
    window.Paddle.Checkout.open({
      transactionId,
      settings: { successUrl: checkoutSuccessUrl(transactionId, window.location.origin) },
    });

    return true;
  };

  const all = plans.data ?? [];
  const hasYearly = all.some((plan) => plan.interval === "yearly");
  const shown = plansForInterval(all, interval);
  const displayName = (plan: Plan) => monthlyCounterpart(all, plan)?.name ?? plan.name;
  const savings = yearlySavings(all);

  // The paid plan a confirmation is open for, when choosing it bills the card on file at once.
  const chargedPlan =
    paidChange?.plan ?? (downgrade && paidPlanChange(subscription.data, downgrade) === "charge" ? downgrade : null);
  const preview = usePlanChangePreview(chargedPlan?.id ?? null);
  const charge = chargedPlan ? (
    <PlanChangeCharge
      preview={preview.data}
      loading={preview.isFetching}
      trialing={subscription.data?.status === "trialing"}
    />
  ) : null;

  const subscribe = useMutation({
    mutationFn: (plan: Plan) =>
      // The API grants the plan's trial only once per organization, so asking for it is always safe.
      api<Envelope<Checkout>>("/subscriptions", { method: "POST", body: { plan_id: plan.id, use_trial: true } }).then(
        (result) => result.data,
      ),
    onSuccess: async (checkout) => {
      if (checkout.action === "scheduled") {
        // The paid plan runs to the end of its period; the billing page shows when.
        await queryClient.invalidateQueries({ queryKey: keys.all(organization.id) });
        toast.success(t("plans.scheduled"));
        router.push("/settings/billing");
        return;
      }

      if (
        checkout.action === "checkout" &&
        isTransactionId(checkout.session_id) &&
        openPaddleCheckout(checkout.session_id)
      ) {
        return;
      }

      const url = new URL(checkout.checkout_url, window.location.origin);
      if (url.origin === window.location.origin) {
        // Free plans switch at once and come back here.
        await queryClient.invalidateQueries({ queryKey: keys.all(organization.id) });
        router.push(`${url.pathname}${url.search}`);
      } else {
        window.location.assign(url.toString());
      }
    },
    onError: (error) => {
      if (error instanceof ApiError && error.status === 422 && error.fieldErrors.plan_id) {
        return toast.error(error.fieldErrors.plan_id[0]);
      }
      if (error instanceof ApiError && error.status >= 500) {
        return toast.error(t("plans.checkoutFailed"));
      }
      toastError(error, tc);
    },
  });

  const choose = (plan: Plan) => {
    const monitors = usage.data?.monitors.current ?? 0;
    const limit = plan.limits.monitors ?? 0;
    const losesHeartbeat =
      !plan.features.includes("heartbeat-monitors") && currentPlan?.features.includes("heartbeat-monitors");

    if ((limit >= 0 && monitors > limit) || losesHeartbeat || (currentPlan && plan.price < currentPlan.price)) {
      setDowngrade(plan);
      return;
    }

    // Paying for the new plan goes straight to the card on file: ask first.
    const kind = paidPlanChange(subscription.data, plan);
    if (kind) {
      setPaidChange({ plan, kind });
      return;
    }

    subscribe.mutate(plan);
  };

  return (
    <>
      {paddle ? <Script src={PADDLE_JS_URL} strategy="afterInteractive" onReady={preparePaddle} /> : null}
      <PageHeader
        title={t("plans.title")}
        description={t("plans.description")}
        back={isAdmin ? { href: "/settings/billing", label: t("plans.back") } : undefined}
        actions={
          hasYearly ? (
            <Tabs value={interval} onValueChange={(value) => setBillingInterval(value as Interval)}>
              <TabsList>
                <TabsTrigger value="monthly">{t("plans.monthly")}</TabsTrigger>
                <TabsTrigger value="yearly">
                  {t("plans.yearly")}
                  {savings > 0 ? (
                    <span className="ml-1.5 text-xs text-muted-foreground tabular-nums">−{savings}%</span>
                  ) : null}
                </TabsTrigger>
              </TabsList>
            </Tabs>
          ) : undefined
        }
      />

      {plans.isError ? (
        <QueryError error={plans.error} onRetry={() => plans.refetch()} />
      ) : plans.isPending || subscription.isPending ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          <Skeleton className="h-112 rounded-lg" />
          <Skeleton className="h-112 rounded-lg" />
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:max-w-4xl">
          {shown.map((plan) => {
            const current = currentPlan?.id === plan.id;
            const comingSoon = plan.coming_soon === true && !current;
            const pending = subscribe.isPending && subscribe.variables?.id === plan.id;
            // While paid plans are off, they are granted by hand on request.
            const requestHref = comingSoon
              ? planRequestHref(
                  {
                    subject: t("plans.requestSubject", { plan: displayName(plan), organization: organization.name }),
                    body: t("plans.requestBody", {
                      plan: displayName(plan),
                      organization: organization.name,
                      id: organization.id,
                    }),
                  },
                  contactEmail,
                )
              : null;

            return (
              <section
                key={plan.id}
                className={cn(
                  "flex flex-col gap-6 rounded-lg border bg-background p-6",
                  current && "border-foreground/40",
                )}
                aria-labelledby={`plan-${plan.id}`}
              >
                <div className="grid gap-2">
                  <div className="flex items-center justify-between gap-3">
                    <h2 id={`plan-${plan.id}`} className="text-lg font-semibold tracking-tight">
                      {displayName(plan)}
                    </h2>
                    {current || comingSoon ? (
                      <span className="text-xs text-muted-foreground">
                        {current ? t("plans.current") : requestHref ? t("plans.earlyAccess") : t("plans.comingSoon")}
                      </span>
                    ) : null}
                  </div>
                </div>
                <p className="flex items-baseline gap-1.5">
                  <span className="text-3xl font-semibold tracking-tight tabular-nums">
                    {formatPlanPrice(plan, locale)}
                  </span>
                  {plan.interval !== "lifetime" ? (
                    <span className="text-sm text-muted-foreground">{t(`per.${plan.interval}`)}</span>
                  ) : null}
                </p>
                <PlanFeatures plan={plan} className="flex-1 [&_.text-up]:text-foreground" />
                {requestHref && isAdmin ? (
                  <div className="grid gap-2">
                    <Button asChild>
                      <a href={requestHref}>
                        <MailIcon />
                        {t("plans.request", { plan: displayName(plan) })}
                      </a>
                    </Button>
                    <p className="text-xs text-muted-foreground">{t("plans.requestNote")}</p>
                  </div>
                ) : (
                  <Button
                    variant={current || comingSoon ? "outline" : "default"}
                    disabled={current || comingSoon || !isAdmin || subscribe.isPending}
                    onClick={() => choose(plan)}
                  >
                    {current
                      ? t("plans.current")
                      : comingSoon
                        ? t("plans.comingSoon")
                        : pending
                          ? t("plans.redirecting")
                          : t("plans.choose", { plan: displayName(plan) })}
                  </Button>
                )}
              </section>
            );
          })}
        </div>
      )}

      {!isAdmin ? <p className="mt-6 text-sm text-muted-foreground">{t("plans.adminOnly")}</p> : null}
      {isAdmin && plans.isSuccess ? (
        // Shown before checkout: paid plans renew on their own, under the terms and the refund policy.
        <p className="mt-6 max-w-4xl text-xs text-pretty text-muted-foreground">
          {t.rich("plans.legalNote", {
            terms: (chunks) => (
              <Link href="/terms" className="underline underline-offset-4 hover:text-foreground">
                {chunks}
              </Link>
            ),
            refunds: (chunks) => (
              <Link href="/refunds" className="underline underline-offset-4 hover:text-foreground">
                {chunks}
              </Link>
            ),
          })}
        </p>
      ) : null}

      <ConfirmDialog
        open={downgrade !== null}
        onOpenChange={(open) => !open && setDowngrade(null)}
        title={t("plans.downgradeTitle", { plan: downgrade ? displayName(downgrade) : "" })}
        description={
          // A plan granted by hand has no paid period to run out: it switches at once.
          downgrade && downgrade.price === 0 && (currentPlan?.price ?? 0) > 0 && !subscription.data?.is_local
            ? t("plans.downgradeScheduled")
            : downgrade && paidPlanChange(subscription.data, downgrade) === "charge"
              ? `${t("plans.downgradeDescription")} ${t("plans.changeChargeNote")}`
              : t("plans.downgradeDescription")
        }
        confirmLabel={t("plans.downgradeConfirm")}
        confirmDisabled={chargedPlan !== null && preview.isFetching}
        onConfirm={async () => {
          if (downgrade) await subscribe.mutateAsync(downgrade);
        }}
      >
        {downgrade ? charge : null}
      </ConfirmDialog>

      <ConfirmDialog
        open={paidChange !== null}
        onOpenChange={(open) => !open && setPaidChange(null)}
        title={t("plans.changeTitle", { plan: paidChange ? displayName(paidChange.plan) : "" })}
        description={
          paidChange
            ? t(paidChange.kind === "trial" ? "plans.changeTrialDescription" : "plans.changeChargeDescription", {
                plan: displayName(paidChange.plan),
                price: `${formatPlanPrice(paidChange.plan, locale)} ${
                  paidChange.plan.interval === "lifetime" ? "" : t(`per.${paidChange.plan.interval}`)
                }`.trim(),
              })
            : undefined
        }
        confirmVariant="default"
        confirmDisabled={preview.isFetching}
        confirmLabel={paidChange?.kind === "charge" ? t("plans.changeChargeConfirm") : t("plans.downgradeConfirm")}
        onConfirm={async () => {
          if (paidChange) await subscribe.mutateAsync(paidChange.plan);
        }}
      >
        {paidChange ? charge : null}
      </ConfirmDialog>
    </>
  );
}

/**
 * The amount the payment provider charges at once for the change. Nothing is
 * shown when it cannot tell: the dialog's description still says the card on
 * file is billed.
 */
function PlanChangeCharge({
  preview,
  loading,
  trialing,
}: {
  preview: PlanChangePreview | null | undefined;
  loading: boolean;
  trialing: boolean;
}) {
  const t = useTranslations("billing.plans");
  const locale = useLocale();

  if (loading) {
    return <Skeleton className="h-14 rounded-lg" aria-label={t("chargeLoading")} />;
  }

  if (!preview) {
    return null;
  }

  if (!preview.charged_now) {
    return (
      <p className="rounded-lg border bg-muted/40 p-3 text-sm">
        {trialing ? t("chargeNoneTrial") : t("chargeNoneNextInvoice")}
      </p>
    );
  }

  if (preview.amount_due === null || !preview.currency) {
    return null;
  }

  if (preview.amount_due === 0) {
    return <p className="rounded-lg border bg-muted/40 p-3 text-sm">{t("chargeCovered")}</p>;
  }

  return (
    <div className="grid gap-1 rounded-lg border bg-muted/40 p-3">
      <p className="flex items-baseline justify-between gap-3 text-sm">
        <span>{t("chargeNow")}</span>
        <span className="text-lg font-semibold tabular-nums">
          {formatPlanPrice({ price: preview.amount_due, currency: preview.currency.toUpperCase() }, locale)}
        </span>
      </p>
      <p className="text-xs text-muted-foreground">{t("chargeNowNote")}</p>
    </div>
  );
}
