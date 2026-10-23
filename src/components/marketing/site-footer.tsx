import Link from "next/link";
import { getTranslations } from "next-intl/server";

import { Brand } from "@/components/brand";
import { APP_NAME } from "@/lib/config";

export async function SiteFooter() {
  const t = await getTranslations("marketing");

  const columns = [
    {
      title: t("footer.product"),
      links: [
        { href: "/features", label: t("nav.features") },
        { href: "/pricing", label: t("nav.pricing") },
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
        { href: "/refunds", label: t("footer.refunds") },
        { href: "/contact", label: t("footer.contact") },
      ],
    },
  ];

  return (
    <footer className="border-t bg-muted/30">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-[1fr_auto_auto_auto] md:gap-16">
        <div className="grid max-w-xs content-start gap-3">
          <Link
            href="/"
            className="w-fit rounded-md focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
          >
            <Brand />
          </Link>
          <p className="text-sm text-pretty text-muted-foreground">{t("footer.tagline")}</p>
        </div>
        {columns.map((column) => (
          <div key={column.title} className="grid content-start gap-3">
            <h2 className="text-sm font-medium">{column.title}</h2>
            <ul className="grid gap-2 text-sm text-muted-foreground">
              {column.links.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="underline-offset-4 hover:text-foreground hover:underline">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t">
        <p className="mx-auto max-w-6xl px-4 py-6 text-xs text-muted-foreground sm:px-6">
          {t("footer.rights", { year: new Date().getFullYear(), app: APP_NAME })}
        </p>
      </div>
    </footer>
  );
}
