"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ExternalLinkIcon } from "lucide-react";
import Link from "next/link";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";

import { formatPlanPrice } from "@/components/billing/plan-features";
import { useSession } from "@/components/app/session-provider";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { QueryError } from "@/components/query-error";
import { SettingsCard } from "@/components/settings/settings-card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { api } from "@/lib/api/client";
import { ApiError } from "@/lib/api/errors";
import type { Envelope, Subscription, UsageEntry } from "@/lib/api/types";
import { paymentIssue } from "@/lib/payment-status";
import { keys, useMonitoringUsage, useSubscription, useUsage } from "@/lib/queries";
import { toastError } from "@/lib/toast-error";
import { cn } from "@/lib/utils";

const STATUS_DOTS: Record<Subscription["status"], string> = {
  active: "bg-up",
  trialing: "bg-pending",
  past_due: "bg-down",
  canceled: "bg-pending",
  expired: "bg-pending",
};

const STATUS_LABELS: Record<Subscription["status"], string> = {
  active: "text-foreground",
  trialing: "text-muted-foreground",
  past_due: "text-down",
  canceled: "text-muted-foreground",
  expired: "text-muted-foreground",
};

export function BillingSettings() {
  return (
    <div className="grid gap-6">
      <PlanCard />
      <UsageCard />
    </div>
  );
}

function PlanCard() {
  const t = useTranslations("billing");
  const tc = useTranslations("common");
  const format = useFormatter();
  const locale = useLocale();
  const queryClient = useQueryClient();
  const { organization } = useSession();
  const subscription = useSubscription();
  const [confirmCancel, setConfirmCancel] = useState(false);

  const cancel = useMutation({
    mutationFn: () => api<Envelope<Subscription>>("/subscriptions", { method: "DELETE" }),
    onSuccess: (result) => {
      queryClient.setQueryData(keys.subscription(organization.id), result.data);
      toast.success(t("cancel.done"));
    },
    onError: (error) => toastError(error, tc),
  });

  // Card, invoices and receipts live in the payment provider's customer portal.
  const portal = useMutation({
    mutationFn: () =>
      api<Envelope<{ url: string }>>("/subscriptions/portal", { method: "POST" }).then((result) => result.data.url),
    onSuccess: (url) => window.location.assign(url),
    onError: (error) => {
      if (error instanceof ApiError && error.status === 404) return toast.error(t("portal.none"));
      if (error instanceof ApiError && error.status >= 500) return toast.error(t("portal.failed"));
      toastError(error, tc);
    },
  });

  if (subscription.isError) {
    return <QueryError error={subscription.error} onRetry={() => subscription.refetch()} />;
  }

  if (subscription.isPending) {
    return <Skeleton className="h-48 rounded-lg" />;
  }

  const current = subscription.data;
  const plan = current?.plan;
  const date = (value: string) => format.dateTime(new Date(value), { dateStyle: "long" });
  const ending =
    current && (current.cancel_at_period_end || current.on_grace_period)
      ? (current.cancel_at ?? current.ends_at)
      : null;
  const paid = plan !== null && plan !== undefined && plan.price > 0;
  // Granted by hand: there is no payment provider customer to manage or subscription to cancel.
  const billed = paid && !current?.is_local;

  let note: string | null = null;
  if (!current) note = t("plan.none");
  else if (paid && current.is_local) note = t("plan.granted");
  else if (ending) note = t("plan.ends", { date: date(ending) });
  else if (current.is_trialing && current.trial_ends_at)
    note = t("plan.trialEnds", { date: date(current.trial_ends_at) });
  else if (current.status === "past_due") {
    const issue = paymentIssue(current);
    note =
      issue?.kind === "lapsed"
        ? t("plan.pastDueLapsed")
        : issue?.endsAt
          ? t("plan.pastDueGrace", { date: date(issue.endsAt) })
          : t("plan.pastDue");
  } else if (current.starts_at) note = t("plan.since", { date: date(current.starts_at) });

  return (
    <SettingsCard
      title={t("plan.title")}
      description={t("plan.description")}
      footerNote={note}
      footer={
        <>
          {billed ? (
            <Button
              variant="ghost"
              size="sm"
              className="text-muted-foreground hover:text-foreground"
              disabled={portal.isPending || portal.isSuccess}
              onClick={() => portal.mutate()}
            >
              {portal.isPending || portal.isSuccess ? t("portal.opening") : t("portal.action")}
              <ExternalLinkIcon />
            </Button>
          ) : null}
          {billed && !ending ? (
            <Button
              variant="ghost"
              size="sm"
              className="text-muted-foreground hover:text-foreground"
              onClick={() => setConfirmCancel(true)}
            >
              {t("cancel.action")}
            </Button>
          ) : null}
          <Button size="sm" asChild>
            <Link href="/plans">{paid ? t("plan.change") : t("plan.upgrade")}</Link>
          </Button>
        </>
      }
    >
      {plan ? (
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="grid gap-1">
            <div className="flex items-center gap-2.5">
              <span className="text-xl font-semibold tracking-tight">{plan.name}</span>
              {current ? (
                <span
                  className={cn(
                    "inline-flex items-center gap-2 text-sm whitespace-nowrap",
                    STATUS_LABELS[current.status],
                  )}
                >
                  <span className={cn("size-2 rounded-full", STATUS_DOTS[current.status])} aria-hidden="true" />
                  {ending ? t("status.ending") : t(`status.${current.status}`)}
                </span>
              ) : null}
            </div>
          </div>
          <p className="text-sm text-muted-foreground">
            <span className="text-2xl font-semibold tracking-tight text-foreground tabular-nums">
              {formatPlanPrice(plan, locale)}
            </span>
            {plan.interval !== "lifetime" ? ` ${t(`per.${plan.interval}`)}` : null}
          </p>
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">{t("plan.noneHelp")}</p>
      )}

      <ConfirmDialog
        open={confirmCancel}
        onOpenChange={setConfirmCancel}
        title={t("cancel.title")}
        description={t("cancel.description")}
        confirmLabel={t("cancel.confirm")}
        onConfirm={() => cancel.mutateAsync()}
      />
    </SettingsCard>
  );
}

function UsageCard() {
  const t = useTranslations("billing.usage");
  const format = useFormatter();
  const usage = useUsage();
  const monitoring = useMonitoringUsage();

  if (usage.isError) {
    return <QueryError error={usage.error} onRetry={() => usage.refetch()} />;
  }

  const rows: { key: string; label: string; entry?: UsageEntry }[] = [
    { key: "monitors", label: t("monitors"), entry: usage.data?.monitors },
    { key: "status_pages", label: t("statusPages"), entry: usage.data?.status_pages },
    { key: "users", label: t("members"), entry: usage.data?.users },
  ];

  return (
    <SettingsCard title={t("title")} description={t("description")}>
      {usage.isPending ? (
        <div className="grid gap-5">
          {rows.map((row) => (
            <Skeleton key={row.key} className="h-10" />
          ))}
        </div>
      ) : (
        <dl className="grid gap-5">
          {rows.map(({ key, label, entry }) => {
            if (!entry) return null;
            const unlimited = entry.limit < 0;
            const percentage = unlimited || entry.limit === 0 ? 0 : Math.min(100, (entry.current / entry.limit) * 100);

            return (
              <div key={key} className="grid gap-2">
                <div className="flex items-baseline justify-between gap-4 text-sm">
                  <dt className="font-medium">{label}</dt>
                  <dd className="text-muted-foreground tabular-nums">
                    {unlimited
                      ? t("unlimited", { current: format.number(entry.current) })
                      : t("of", { current: format.number(entry.current), limit: format.number(entry.limit) })}
                  </dd>
                </div>
                {!unlimited ? (
                  <Progress
                    value={percentage}
                    className="h-1.5"
                    aria-label={label}
                    indicatorClassName={cn(
                      percentage >= 100 ? "bg-down" : percentage >= 80 ? "bg-paused" : "bg-primary",
                    )}
                  />
                ) : null}
              </div>
            );
          })}
          <div className="flex items-baseline justify-between gap-4 border-t pt-4 text-sm">
            <dt className="font-medium">{t("checks")}</dt>
            <dd className="text-muted-foreground tabular-nums">
              {monitoring.data ? format.number(monitoring.data.checks_this_month) : "—"}
            </dd>
          </div>
        </dl>
      )}
    </SettingsCard>
  );
}
