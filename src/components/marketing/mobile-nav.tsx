"use client";

import { MenuIcon } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useState } from "react";

import { Brand } from "@/components/brand";
import { pillButton } from "@/components/marketing/frame";
import { LocaleSwitcher, ThemeSwitcher } from "@/components/preferences";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";

const LINKS = [
  { href: "/", key: "home" },
  { href: "/features", key: "features" },
  { href: "/pricing", key: "pricing" },
] as const;

export function MobileNav({ signedIn }: { signedIn: boolean }) {
  const t = useTranslations("marketing.nav");
  const tc = useTranslations("common");
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon-sm" className="md:hidden" aria-label={t("openMenu")}>
          <MenuIcon />
        </Button>
      </SheetTrigger>
      <SheetContent side="right" className="w-72 gap-0" closeLabel={tc("actions.close")} aria-describedby={undefined}>
        <SheetHeader className="border-b">
          <SheetTitle>
            <Brand />
          </SheetTitle>
        </SheetHeader>
        <nav aria-label={t("label")} className="grid gap-1 p-4">
          {LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={close}
              className="rounded-md px-3 py-2 text-sm font-medium transition-colors hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
            >
              {t(link.key)}
            </Link>
          ))}
        </nav>
        <div className="mt-auto grid gap-2 border-t p-4">
          {signedIn ? (
            <Button asChild className={pillButton}>
              <Link href="/dashboard" onClick={close}>
                {t("dashboard")}
              </Link>
            </Button>
          ) : (
            <>
              <Button asChild className={pillButton}>
                <Link href="/register" onClick={close}>
                  {t("getStarted")}
                </Link>
              </Button>
              <Link
                href="/login"
                onClick={close}
                className="rounded-md py-2 text-center text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
              >
                {t("signIn")}
              </Link>
            </>
          )}
          <div className="flex items-center justify-between pt-2">
            <LocaleSwitcher />
            <ThemeSwitcher />
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
