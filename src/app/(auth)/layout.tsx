import Link from "next/link";
import { getTranslations } from "next-intl/server";

import { AuthBackLink } from "@/components/auth/auth-back-link";
import { Brand } from "@/components/brand";
import { FrameMarks, Rails } from "@/components/frame";
import { TowerDiagram } from "@/components/marketing/kule-tower";
import { LocaleSwitcher, ThemeSwitcher } from "@/components/preferences";
import { FlagsProvider } from "@/components/providers/flags-provider";
import { APP_NAME } from "@/lib/config";
import { getFlags } from "@/lib/flags-server";
import { isSelfHosted } from "@/lib/self-hosted";

const quietLink =
  "rounded-sm transition-colors outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50";

/**
 * Sign-in, sign-up and their steps, on the same framed sheet as the marketing
 * site and the app, split in two: the tower from the landing page on the left,
 * so the page shows what the account is for, and the form on the right, set on
 * the page itself rather than in a card. Below lg the panel gives way and the
 * form has the frame to itself.
 */
export default async function AuthLayout({ children }: LayoutProps<"/">) {
  const flags = await getFlags();
  const t = await getTranslations("marketing");

  return (
    <FlagsProvider flags={flags}>
      <Rails className="*:min-h-dvh">
        <div className="grid min-h-dvh lg:grid-cols-2">
          <aside className="hidden min-w-0 flex-col border-r lg:flex">
            <div className="flex h-16 items-center px-10">
              <Link
                href="/"
                className="flex items-center rounded-md focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
              >
                <Brand />
              </Link>
            </div>
            {/*
             * The headline and the tower as one group, centred like the form beside it: a tall screen splits its
             * spare height above and below the group instead of opening a hole between the headline and the tower.
             */}
            <div className="my-auto grid py-12">
              <p className="px-10 pb-10 text-4xl leading-[1.05] font-semibold tracking-[-0.04em] text-balance">
                {t("hero.title")}
              </p>
              <div className="relative flex flex-col border-y pt-2">
                <FrameMarks />
                <TowerDiagram stacked />
                {/* Crosshairs where the bottom rule meets the rails, as on the top one. */}
                <div className="absolute inset-x-0 -bottom-px h-px">
                  <FrameMarks />
                </div>
              </div>
            </div>
          </aside>

          <div className="flex min-w-0 flex-col">
            <header className="flex h-16 items-center justify-between gap-4 px-5 sm:px-10">
              <Link
                href="/"
                className="flex items-center rounded-md focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none lg:hidden"
              >
                <Brand />
              </Link>
              <AuthBackLink className="hidden lg:flex" />
              <div className="flex items-center gap-1">
                <LocaleSwitcher />
                <ThemeSwitcher />
              </div>
            </header>
            {/* Auto margins, not justify-center: a form taller than the screen then starts at the top instead of being cut off. */}
            <main className="flex flex-1 flex-col px-5 sm:px-10">
              <div className="m-auto w-full max-w-sm py-12">{children}</div>
            </main>
            <footer className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 px-5 py-5 text-xs text-muted-foreground sm:px-10">
              <p>{t("footer.rights", { year: new Date().getFullYear(), app: APP_NAME })}</p>
              {/* Kule's own legal pages; a self-hosted instance has none of them. */}
              {isSelfHosted() ? null : (
                <nav className="flex gap-4" aria-label={t("footer.legal")}>
                  <Link href="/terms" className={quietLink}>
                    {t("footer.terms")}
                  </Link>
                  <Link href="/privacy" className={quietLink}>
                    {t("footer.privacy")}
                  </Link>
                </nav>
              )}
            </footer>
          </div>
        </div>
      </Rails>
    </FlagsProvider>
  );
}
