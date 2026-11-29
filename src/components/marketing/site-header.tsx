import Link from "next/link";
import { getTranslations } from "next-intl/server";

import { Brand } from "@/components/brand";
import { pillButton } from "@/components/marketing/frame";
import { MobileNav } from "@/components/marketing/mobile-nav";
import { LocaleSwitcher, ThemeSwitcher } from "@/components/preferences";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/features", key: "features" },
  { href: "/pricing", key: "pricing" },
] as const;

const navLink =
  "rounded-md px-2.5 py-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none";

/** The bar sits inside the same rails as the page frame, so the frame starts at the very top. */
export async function SiteHeader({ signedIn }: { signedIn: boolean }) {
  const t = await getTranslations("marketing.nav");

  return (
    <header className="sticky top-0 z-40 border-b bg-background/85 px-4 backdrop-blur-md sm:px-6">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 border-x px-5 sm:px-10">
        <Link
          href="/"
          aria-label={t("home")}
          className="flex items-center rounded-md focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          <Brand />
        </Link>

        <nav aria-label={t("label")} className="hidden items-center gap-1 md:flex">
          {LINKS.map((link) => (
            <Link key={link.href} href={link.href} className={navLink}>
              {t(link.key)}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-1">
          <div className="hidden items-center gap-1 sm:flex">
            <LocaleSwitcher />
            <ThemeSwitcher />
          </div>
          {signedIn ? (
            <Button size="sm" asChild className={cn(pillButton, "ml-2 hidden h-8 px-4 md:inline-flex")}>
              <Link href="/dashboard">{t("dashboard")}</Link>
            </Button>
          ) : (
            <div className="ml-2 hidden items-center gap-2 md:flex">
              <Link href="/login" className={navLink}>
                {t("signIn")}
              </Link>
              <Button size="sm" asChild className={cn(pillButton, "h-8 px-4")}>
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
