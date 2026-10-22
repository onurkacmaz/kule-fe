import Link from "next/link";
import { getTranslations } from "next-intl/server";

import { Brand } from "@/components/brand";
import { MobileNav } from "@/components/marketing/mobile-nav";
import { LocaleSwitcher, ThemeSwitcher } from "@/components/preferences";
import { Button } from "@/components/ui/button";

const LINKS = [
  { href: "/features", key: "features" },
  { href: "/pricing", key: "pricing" },
] as const;

export async function SiteHeader({ signedIn }: { signedIn: boolean }) {
  const t = await getTranslations("marketing.nav");
  const tc = await getTranslations("common");

  return (
    <header className="sticky top-0 z-40 border-b border-transparent bg-background/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-4 sm:px-6">
        <Link
          href="/"
          aria-label={t("home")}
          className="rounded-md focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          <Brand name={tc("appName")} />
        </Link>

        <nav aria-label={t("label")} className="hidden items-center gap-1 md:flex">
          {LINKS.map((link) => (
            <Button key={link.href} variant="ghost" size="sm" asChild className="text-muted-foreground">
              <Link href={link.href}>{t(link.key)}</Link>
            </Button>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-1">
          <div className="hidden items-center gap-1 sm:flex">
            <LocaleSwitcher />
            <ThemeSwitcher />
          </div>
          {signedIn ? (
            <Button size="sm" asChild className="ml-2 hidden md:inline-flex">
              <Link href="/dashboard">{t("dashboard")}</Link>
            </Button>
          ) : (
            <div className="ml-2 hidden items-center gap-2 md:flex">
              <Button variant="ghost" size="sm" asChild>
                <Link href="/login">{t("signIn")}</Link>
              </Button>
              <Button size="sm" asChild>
                <Link href="/register">{t("getStarted")}</Link>
              </Button>
            </div>
          )}
          <MobileNav signedIn={signedIn} />
        </div>
      </div>
    </header>
  );
}
