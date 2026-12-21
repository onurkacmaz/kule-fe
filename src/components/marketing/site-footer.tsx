import Link from "next/link";
import { getTranslations } from "next-intl/server";

import { GithubMark } from "@/components/auth/provider-marks";
import { Brand } from "@/components/brand";
import { FrameSection, Rails } from "@/components/frame";
import { APP_NAME, GITHUB_URL, X_HANDLE, X_URL } from "@/lib/config";

/** The X logo as X publishes it, in the current text color. */
function XLogo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <path
        fill="currentColor"
        d="M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z"
      />
    </svg>
  );
}

/**
 * The frame's last section: links on the rails' grid, then the name set as
 * large as the frame allows, sitting on the bottom edge of the page.
 */
export async function SiteFooter() {
  const t = await getTranslations("marketing");

  const columns = [
    {
      title: t("footer.product"),
      links: [
        { href: "/features", label: t("nav.features") },
        { href: "/pricing", label: t("nav.pricing") },
        { href: "/open-source", label: t("footer.openSource") },
        { href: "/brand", label: t("footer.brand") },
      ],
    },
    {
      title: t("footer.account"),
      links: [
        { href: "/login", label: t("nav.signIn") },
        { href: "/register", label: t("footer.createAccount") },
      ],
    },
    {
      title: t("footer.legal"),
      links: [
        { href: "/terms", label: t("footer.terms") },
        { href: "/privacy", label: t("footer.privacy") },
        { href: "/kvkk", label: t("footer.kvkk") },
        { href: "/cookies", label: t("footer.cookies") },
        { href: "/refunds", label: t("footer.refunds") },
        { href: "/contact", label: t("footer.contact") },
      ],
    },
  ];

  return (
    <Rails>
      <FrameSection>
        <div className="grid gap-10 px-5 pt-14 sm:grid-cols-3 sm:px-10 lg:grid-cols-[minmax(0,2fr)_repeat(3,minmax(0,1fr))]">
          <div className="grid content-start gap-3 sm:col-span-3 lg:col-span-1">
            <Link
              href="/"
              className="w-fit rounded-md focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
            >
              <Brand />
            </Link>
            <p className="max-w-xs text-sm text-pretty text-muted-foreground">{t("footer.tagline")}</p>
            <div className="mt-1 flex flex-wrap items-center gap-x-5 gap-y-2">
              <a
                href={X_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex w-fit items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
              >
                <XLogo className="size-3.5" />
                {X_HANDLE}
              </a>
              <a
                href={GITHUB_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex w-fit items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
              >
                <GithubMark className="size-3.5" />
                GitHub
              </a>
            </div>
          </div>
          {columns.map((column) => (
            <div key={column.title} className="grid content-start gap-3">
              <h2 className="text-sm font-medium">{column.title}</h2>
              <ul className="grid gap-2 text-sm text-muted-foreground">
                {column.links.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className="transition-colors hover:text-foreground">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <p className="px-5 pt-12 text-xs text-muted-foreground sm:px-10">
          {t("footer.rights", { year: new Date().getFullYear(), app: APP_NAME })}
        </p>
        {/* The name, whole on top and sides, its baseline sunk just past the page's bottom edge. */}
        <div className="overflow-hidden">
          <p
            aria-hidden="true"
            className="mt-6 -mb-[0.07em] text-center text-[min(29vw,20rem)] leading-[0.8] font-semibold tracking-[-0.07em] text-foreground/[0.07] select-none"
          >
            {APP_NAME.toLowerCase()}
            <span className="text-up/70">.</span>
          </p>
        </div>
      </FrameSection>
    </Rails>
  );
}
