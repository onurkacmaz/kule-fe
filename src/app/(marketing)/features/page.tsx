import { CheckIcon } from "lucide-react";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import { getMessages, getTranslations } from "next-intl/server";

import { CallToAction } from "@/components/marketing/call-to-action";
import Link from "next/link";

import { displayHeading, FrameSection } from "@/components/frame";
import { McpExamples } from "@/components/marketing/mcp-examples";
import { ArrowUpRight, NavIcon } from "@/components/marketing/nav-icons";
import { SESSION_COOKIE } from "@/lib/config";
import { PRODUCT_PAGES, type ProductPageKey, productHref } from "@/lib/product-pages";
import { cn } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("marketing.featuresPage");

  return { title: t("title"), description: t("description") };
}

const SECTIONS = ["monitoring", "alerting", "status", "team"] as const;

/** The product pages each overview section leads to; team has none of its own. */
const SECTION_PAGES: Record<(typeof SECTIONS)[number], ProductPageKey[]> = {
  monitoring: ["http", "keyword", "heartbeat"],
  alerting: ["alerts", "incidents"],
  status: ["statusPages"],
  team: [],
};

export default async function FeaturesPage() {
  const t = await getTranslations("marketing.featuresPage");
  const nav = await getTranslations("marketing.nav.menu.items");
  const mcp = await getTranslations("marketing.mcp");
  const { sections } = (await getMessages()).marketing.featuresPage;
  const signedIn = (await cookies()).has(SESSION_COOKIE);

  return (
    <>
      <FrameSection marks={false} className="border-t-0">
        <div className="grid gap-5 px-5 pt-16 pb-14 sm:px-10 sm:pt-24 sm:pb-20">
          <h1 className="text-[2.5rem] leading-[1.02] font-semibold tracking-[-0.045em] sm:text-6xl">{t("title")}</h1>
          <p className="max-w-xl text-lg text-pretty text-muted-foreground">{t("description")}</p>
        </div>
      </FrameSection>

      {SECTIONS.map((key) => {
        // The points are listed in the order of the messages file.
        const points = Object.values(sections[key].points);
        const pages = PRODUCT_PAGES.filter((page) => SECTION_PAGES[key].includes(page.key));

        return (
          <FrameSection key={key} aria-labelledby={`feature-${key}`}>
            <div className="grid gap-8 px-5 py-14 sm:px-10 sm:py-20 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] lg:gap-16">
              <div className="grid content-start gap-4">
                <h2 id={`feature-${key}`} className={cn(displayHeading, "lg:text-[2.5rem]")}>
                  {t(`sections.${key}.title`)}
                </h2>
                <p className="max-w-md text-pretty text-muted-foreground">{t(`sections.${key}.description`)}</p>
                {pages.length > 0 ? (
                  <ul className="mt-4 grid justify-items-start gap-1">
                    {pages.map((page) => (
                      <li key={page.key}>
                        <Link
                          href={productHref(page)}
                          className="group/page -mx-2 flex items-center gap-2.5 rounded-md px-2 py-1.5 font-medium transition-colors hover:bg-accent/60 focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
                        >
                          <NavIcon name={page.key} />
                          {nav(`${page.key}.title`)}
                          <ArrowUpRight className="text-muted-foreground transition-transform duration-300 group-hover/page:translate-x-0.5 group-hover/page:-translate-y-0.5" />
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>
              <ul className="grid content-start divide-y border-y">
                {points.map((point) => (
                  <li key={point} className="flex items-start gap-3 py-3.5">
                    <CheckIcon className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                    <span className="text-sm sm:text-base">{point}</span>
                  </li>
                ))}
              </ul>
            </div>
          </FrameSection>
        );
      })}

      <FrameSection aria-labelledby="feature-mcp">
        <div className="grid gap-8 px-5 py-14 sm:px-10 sm:py-20 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] lg:gap-16">
          <div className="grid content-start gap-4">
            <h2 id="feature-mcp" className={cn(displayHeading, "lg:text-[2.5rem]")}>
              {t("sections.mcp.title")}
            </h2>
            <p className="max-w-md text-pretty text-muted-foreground">{t("sections.mcp.description")}</p>
            <p className="max-w-md text-sm text-pretty text-muted-foreground">{mcp("availability")}</p>
          </div>
          <McpExamples />
        </div>
      </FrameSection>

      <CallToAction signedIn={signedIn} />
    </>
  );
}
