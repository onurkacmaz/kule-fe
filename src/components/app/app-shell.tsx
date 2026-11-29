"use client";

import Link from "next/link";
import { useFormatter, useTranslations } from "next-intl";

import { AppNav } from "@/components/app/app-nav";
import { OrgSwitcher } from "@/components/app/org-switcher";
import { PlanMeter } from "@/components/app/plan-card";
import { useSession } from "@/components/app/session-provider";
import { UserMenu } from "@/components/app/user-menu";
import { ResendVerificationButton } from "@/components/auth/resend-verification-button";
import { BrandMark } from "@/components/brand";
import { Rails } from "@/components/frame";
import { Button } from "@/components/ui/button";
import { paymentIssue } from "@/lib/payment-status";
import { useSubscription } from "@/lib/queries";

function VerifyEmailBanner() {
  const t = useTranslations("shell.verifyBanner");
  const { user } = useSession();

  if (user.email_verified_at) {
    return null;
  }

  return (
    <div className="flex flex-col gap-2 border-b px-5 py-3 text-sm sm:flex-row sm:items-center sm:justify-between sm:px-10">
      <p className="flex items-start gap-2.5 text-foreground/90">
        <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-paused" aria-hidden="true" />
        {t("message", { email: user.email })}
      </p>
      <ResendVerificationButton variant="outline" className="h-7 shrink-0 self-start px-2.5 text-xs sm:self-auto" />
    </div>
  );
}

/** A renewal payment failed: the plan is kept for a while, then the free limits apply until it is paid. */
function PaymentBanner() {
  const t = useTranslations("shell.paymentBanner");
  const format = useFormatter();
  const { isAdmin } = useSession();
  const subscription = useSubscription();
  const issue = paymentIssue(subscription.data);

  if (!issue) {
    return null;
  }

  const plan = subscription.data?.plan?.name ?? "";
  const message =
    issue.kind === "lapsed"
      ? t("lapsed", { plan })
      : issue.endsAt
        ? t("grace", { plan, date: format.dateTime(new Date(issue.endsAt), { dateStyle: "long" }) })
        : t("graceUndated", { plan });

  return (
    <div
      role="alert"
      className="flex flex-col gap-2 border-b px-5 py-3 text-sm sm:flex-row sm:items-center sm:justify-between sm:px-10"
    >
      <p className="flex items-start gap-2.5 text-foreground/90">
        <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-down" aria-hidden="true" />
        <span>
          {message}
          {isAdmin ? null : ` ${t("member")}`}
        </span>
      </p>
      {isAdmin ? (
        <Button variant="outline" size="sm" className="h-7 shrink-0 self-start px-2.5 text-xs sm:self-auto" asChild>
          <Link href="/settings/billing">{t("action")}</Link>
        </Button>
      ) : null}
    </div>
  );
}

/** A thin diagonal, the separator between the mark and the organization, as in a path. */
function Slash() {
  return (
    <svg viewBox="0 0 16 24" aria-hidden="true" className="h-6 w-4 shrink-0 stroke-border">
      <path d="M11 3 5 21" strokeWidth="1.25" strokeLinecap="round" fill="none" />
    </svg>
  );
}

/**
 * The signed-in frame: a top bar (mark / organization, plan and account), the
 * sections as tabs that stay on screen while the page scrolls, then the page,
 * all inside the same side rails as the marketing site.
 */
export function AppShell({ children }: { children: React.ReactNode }) {
  const t = useTranslations("shell");

  return (
    <div className="flex min-h-dvh flex-col">
      <Rails>
        <div className="flex h-14 items-center gap-1 px-4 sm:px-9">
          <Link
            href="/dashboard"
            aria-label={t("nav.dashboard")}
            className="rounded-md p-1 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
          >
            <BrandMark className="size-6" />
          </Link>
          <Slash />
          <OrgSwitcher />
          <div className="ml-auto flex items-center gap-2">
            <PlanMeter />
            <UserMenu />
          </div>
        </div>
      </Rails>

      <div className="sticky top-0 z-30 border-b bg-background/85 backdrop-blur-md">
        <Rails>
          <AppNav />
        </Rails>
      </div>

      <Rails className="flex flex-1 flex-col *:flex-1">
        <PaymentBanner />
        <VerifyEmailBanner />
        <main className="px-5 py-8 sm:px-10 sm:py-10">{children}</main>
      </Rails>
    </div>
  );
}
