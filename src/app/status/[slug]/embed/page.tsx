import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";

import { publicPageLocale } from "@/components/public-status/public-locale";
import { getPublicStatusPage } from "@/lib/public-status";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { robots: { index: false } };

const DOTS = {
  operational: "bg-up",
  maintenance: "bg-primary",
  degraded_performance: "bg-degraded",
  partial_outage: "bg-paused",
  major_outage: "bg-down",
  unknown: "bg-pending",
} as const;

/** A small widget of the page's overall status, for customers to show in an iframe on their site. */
export default async function StatusPageEmbed({ params }: PageProps<"/status/[slug]/embed">) {
  const { slug } = await params;
  const result = await getPublicStatusPage(slug, await getLocale());
  const page = result?.kind === "page" ? result.page : null;
  const locale = await publicPageLocale(page?.language);
  const t = await getTranslations({ locale, namespace: "publicStatus" });
  const href = page?.custom_domain ? `https://${page.custom_domain}` : `/status/${slug}`;

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener"
      className="flex h-dvh items-center gap-3 rounded-lg border bg-card px-4 text-card-foreground no-underline"
    >
      <span
        className={cn("size-2.5 shrink-0 rounded-full", page ? DOTS[page.status] : DOTS.unknown)}
        aria-hidden="true"
      />
      <span className="grid min-w-0">
        <span className="truncate text-sm font-medium">
          {page ? t(`overall.${page.status}`) : t("embed.unavailable")}
        </span>
        {page ? <span className="truncate text-xs text-muted-foreground">{page.title}</span> : null}
      </span>
    </a>
  );
}
