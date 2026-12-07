import { CheckIcon, PlusIcon } from "lucide-react";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getMessages, getTranslations } from "next-intl/server";

import { displayHeading, FrameSection, pillButton } from "@/components/frame";
import { CallToAction } from "@/components/marketing/call-to-action";
import { HeartbeatSnippets } from "@/components/marketing/heartbeat-snippets";
import { ArrowLeft, ArrowUpRight, NavIcon } from "@/components/marketing/nav-icons";
import { ProductArtifact } from "@/components/marketing/product-artifacts";
import { Button } from "@/components/ui/button";
import { SESSION_COOKIE } from "@/lib/config";
import { findProductPage, PRODUCT_PAGES, productHref, relatedProductPages } from "@/lib/product-pages";
import { cn } from "@/lib/utils";

/** Every product page's copy has this shape; the keys inside each part differ per page. */
type ProductCopy = {
  title: string;
  lead: string;
  facts: Record<string, { value: string; label: string }>;
  sections: Record<string, { title: string; description: string; points: Record<string, string> }>;
  faq: Record<string, { question: string; answer: string }>;
};

export const dynamicParams = false;

export function generateStaticParams() {
  return PRODUCT_PAGES.map((page) => ({ slug: page.slug }));
}

export async function generateMetadata({ params }: PageProps<"/features/[slug]">): Promise<Metadata> {
  const page = findProductPage((await params).slug);
  if (!page) notFound();
  const t = await getTranslations(`marketing.productPages.${page.key}`);

  return { title: t("metaTitle"), description: t("metaDescription") };
}

const focusRing = "focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none";

export default async function ProductPage({ params }: PageProps<"/features/[slug]">) {
  const page = findProductPage((await params).slug);
  if (!page) notFound();

  const t = await getTranslations("marketing");
  const copy = (await getMessages()).marketing.productPages[page.key] as ProductCopy;
  const signedIn = (await cookies()).has(SESSION_COOKIE);
  const facts = Object.entries(copy.facts);
  const pro = page.plan === "pro";

  return (
    <>
      <FrameSection marks={false} className="border-t-0">
        <div className="grid gap-8 px-5 pt-10 pb-12 sm:px-10 sm:pt-14 sm:pb-16">
          <Link
            href="/features"
            className={cn(
              "inline-flex items-center gap-1.5 justify-self-start rounded-md text-sm text-muted-foreground transition-colors hover:text-foreground",
              focusRing,
            )}
          >
            <ArrowLeft />
            {t("productPage.allFeatures")}
          </Link>
          <h1 className="max-w-4xl text-[2.125rem] leading-[1.06] font-semibold tracking-[-0.045em] text-balance sm:text-[3.25rem]">
            {copy.title}
          </h1>
          <div className="grid gap-6 md:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] md:items-end md:gap-16">
            <p className="max-w-2xl text-lg text-pretty text-muted-foreground">{copy.lead}</p>
            <div className="grid justify-items-start gap-3 md:justify-items-end">
              <Button asChild className={pillButton}>
                {signedIn ? (
                  <Link href="/dashboard">{t("nav.dashboard")}</Link>
                ) : pro ? (
                  <Link href="/pricing">{t("productPage.startPro")}</Link>
                ) : (
                  <Link href="/register">{t("productPage.start")}</Link>
                )}
              </Button>
              <p className="flex items-center gap-2 text-sm text-muted-foreground">
                <span className={cn("size-1.5 rounded-full", pro ? "bg-foreground" : "bg-up")} aria-hidden="true" />
                {pro ? t("productPage.planPro") : t("productPage.planAll")}
              </p>
            </div>
          </div>
        </div>
      </FrameSection>

      <FrameSection>
        <div className="grid gap-3 px-5 py-10 sm:px-10 sm:py-14">
          <ProductArtifact page={page.key} />
          <p className="text-xs text-muted-foreground">{t("productPage.sample")}</p>
        </div>
      </FrameSection>

      <FrameSection>
        <dl
          className={cn("grid gap-px bg-border", facts.length === 4 ? "grid-cols-2 lg:grid-cols-4" : "sm:grid-cols-3")}
        >
          {facts.map(([key, fact]) => (
            // The label is the term and comes first; the figure is drawn above it.
            <div
              key={key}
              className="flex flex-col-reverse justify-end gap-1.5 bg-background px-5 py-7 sm:px-10 sm:py-9"
            >
              <dt className="text-sm text-pretty text-muted-foreground">{fact.label}</dt>
              <dd className="text-[1.75rem] leading-none font-semibold tracking-[-0.02em] whitespace-nowrap sm:text-3xl">
                {fact.value}
              </dd>
            </div>
          ))}
        </dl>
      </FrameSection>

      {page.key === "heartbeat" ? (
        <FrameSection>
          <div className="px-5 py-10 sm:px-10 sm:py-14">
            <HeartbeatSnippets label={t("productPages.heartbeat.snippets")} />
          </div>
        </FrameSection>
      ) : null}

      {Object.entries(copy.sections).map(([key, section]) => (
        <FrameSection key={key} aria-labelledby={`section-${key}`}>
          <div className="grid gap-8 px-5 py-14 sm:px-10 sm:py-20 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] lg:gap-16">
            <div className="grid content-start gap-4">
              <h2 id={`section-${key}`} className={cn(displayHeading, "lg:text-[2.5rem]")}>
                {section.title}
              </h2>
              <p className="max-w-md text-pretty text-muted-foreground">{section.description}</p>
            </div>
            <ul className="grid content-start divide-y border-y">
              {Object.entries(section.points).map(([point, text]) => (
                <li key={point} className="flex items-start gap-3 py-3.5">
                  <CheckIcon className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                  <span className="text-sm sm:text-base">{text}</span>
                </li>
              ))}
            </ul>
          </div>
        </FrameSection>
      ))}

      <FrameSection aria-labelledby="product-faq">
        <div className="grid gap-8 px-5 py-14 sm:px-10 sm:py-20 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)] lg:gap-16">
          <h2 id="product-faq" className={cn(displayHeading, "lg:sticky lg:top-24 lg:self-start")}>
            {t("productPage.faqTitle")}
          </h2>
          <div className="divide-y border-y">
            {Object.entries(copy.faq).map(([key, item]) => (
              <details key={key} className="group [&_summary::-webkit-details-marker]:hidden">
                <summary
                  className={cn(
                    "flex cursor-pointer list-none items-center justify-between gap-6 py-5 text-left font-medium transition-colors hover:text-muted-foreground",
                    focusRing,
                  )}
                >
                  {item.question}
                  <PlusIcon
                    className="size-4 shrink-0 text-muted-foreground transition-transform duration-200 group-open:rotate-45"
                    aria-hidden="true"
                  />
                </summary>
                <p className="max-w-2xl pb-6 text-pretty text-muted-foreground">{item.answer}</p>
              </details>
            ))}
          </div>
        </div>
      </FrameSection>

      <FrameSection aria-labelledby="related">
        <h2 id="related" className="px-5 pt-14 pb-6 text-xl font-semibold tracking-[-0.02em] sm:px-10 sm:pt-20">
          {t("productPage.relatedTitle")}
        </h2>
        <ul className="grid gap-px border-t bg-border sm:grid-cols-3">
          {relatedProductPages(page).map((related) => (
            <li key={related.key} className="bg-background">
              <Link
                href={productHref(related)}
                className={cn(
                  "group/related flex h-full items-start gap-3 px-5 py-6 transition-colors hover:bg-accent/60 sm:px-10 sm:py-8",
                  focusRing,
                )}
              >
                <NavIcon name={related.key} className="mt-px" />
                <span className="grid min-w-0 flex-1 gap-1">
                  <span className="flex items-center justify-between gap-3 font-medium">
                    {t(`nav.menu.items.${related.key}.title`)}
                    <ArrowUpRight className="text-muted-foreground transition-transform duration-300 group-hover/related:translate-x-0.5 group-hover/related:-translate-y-0.5" />
                  </span>
                  <span className="text-sm text-muted-foreground">
                    {t(`nav.menu.items.${related.key}.description`)}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </FrameSection>

      <CallToAction signedIn={signedIn} />
    </>
  );
}
