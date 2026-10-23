"use client";

import { MenuIcon } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useState } from "react";

import { AppSidebar } from "@/components/app/app-sidebar";
import { useSession } from "@/components/app/session-provider";
import { ResendVerificationButton } from "@/components/auth/resend-verification-button";
import { BrandMark } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { APP_NAME } from "@/lib/config";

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
          <Link href="/dashboard" className="flex items-center gap-2 font-semibold tracking-tight">
            <BrandMark className="size-6" />
            {APP_NAME}
          </Link>
        </header>
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetContent side="left" className="w-72 p-0" closeLabel={tc("actions.close")}>
            <SheetTitle className="sr-only">{t("nav.main")}</SheetTitle>
            <SheetDescription className="sr-only">{t("nav.main")}</SheetDescription>
            <AppSidebar onNavigate={() => setOpen(false)} />
          </SheetContent>
        </Sheet>

        <VerifyEmailBanner />
        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <div className="mx-auto w-full max-w-6xl">{children}</div>
        </main>
      </div>
    </div>
  );
}
