"use client";

import { MenuIcon } from "lucide-react";
import Link from "next/link";
import { useFormatter, useTranslations } from "next-intl";
import { useState } from "react";

import { AppSidebar } from "@/components/app/app-sidebar";
import { useSession } from "@/components/app/session-provider";
import { ResendVerificationButton } from "@/components/auth/resend-verification-button";
import { BrandMark, Wordmark } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { paymentIssue } from "@/lib/payment-status";
import { useSubscription } from "@/lib/queries";

function VerifyEmailBanner() {
  const t = useTranslations("shell.verifyBanner");
  const { user } = useSession();

  if (user.email_verified_at) {
    return null;
  }

  return (
    <div className="flex flex-col gap-2 border-b bg-paused/10 px-4 py-2.5 text-sm sm:flex-row sm:items-center sm:justify-between lg:px-8">
      <p className="text-foreground/90">{t("message", { email: user.email })}</p>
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
      className="flex flex-col gap-2 border-b bg-down/10 px-4 py-2.5 text-sm sm:flex-row sm:items-center sm:justify-between lg:px-8"
    >
      <p className="text-foreground/90">
        {message}
        {isAdmin ? null : ` ${t("member")}`}
      </p>
      {isAdmin ? (
        <Button variant="outline" size="sm" className="h-7 shrink-0 self-start px-2.5 text-xs sm:self-auto" asChild>
          <Link href="/settings/billing">{t("action")}</Link>
        </Button>
      ) : null}
    </div>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const t = useTranslations("shell");
  const tc = useTranslations("common");
  const [open, setOpen] = useState(false);

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[15rem_1fr]">
      <aside className="sticky top-0 hidden h-dvh border-r border-sidebar-border lg:block">
        <AppSidebar />
      </aside>

      <div className="flex min-w-0 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b bg-background/95 px-4 backdrop-blur supports-[backdrop-filter]:bg-background/80 lg:hidden">
          <Button variant="ghost" size="icon-sm" onClick={() => setOpen(true)} aria-label={t("mobileMenu")}>
            <MenuIcon />
          </Button>
          <Link href="/dashboard" className="flex items-center gap-2">
            <BrandMark className="size-6" />
            <Wordmark className="text-lg" />
          </Link>
        </header>
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetContent side="left" className="w-72 p-0" closeLabel={tc("actions.close")}>
            <SheetTitle className="sr-only">{t("nav.main")}</SheetTitle>
            <SheetDescription className="sr-only">{t("nav.main")}</SheetDescription>
            <AppSidebar onNavigate={() => setOpen(false)} />
          </SheetContent>
        </Sheet>

        <PaymentBanner />
        <VerifyEmailBanner />
        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <div className="mx-auto w-full max-w-6xl">{children}</div>
        </main>
      </div>
    </div>
  );
}
