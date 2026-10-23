import {
  ActivityIcon,
  ArrowRightIcon,
  BellRingIcon,
  Building2Icon,
  CheckIcon,
  FileDownIcon,
  GlobeIcon,
  HeartPulseIcon,
  KeyRoundIcon,
  LanguagesIcon,
  type LucideIcon,
  ScrollTextIcon,
  SirenIcon,
  TextSearchIcon,
  UsersIcon,
} from "lucide-react";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";

import { CallToAction } from "@/components/marketing/call-to-action";
import { Customers } from "@/components/marketing/customers";
import { Faq } from "@/components/marketing/faq";
import { PricingTable } from "@/components/marketing/pricing-table";
import { ProductPreview } from "@/components/marketing/product-preview";
import { SectionHeading } from "@/components/marketing/section-heading";
import { StatusPagePreview } from "@/components/marketing/status-page-preview";
import { Button } from "@/components/ui/button";
import { APP_NAME, SESSION_COOKIE } from "@/lib/config";
import { getPublicPlans } from "@/lib/public-plans";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("marketing.meta");

  return { title: { absolute: t("title", { app: APP_NAME }) }, description: t("description") };
}

const FEATURES: { key: "http" | "keyword" | "heartbeat" | "alerts" | "incidents" | "statusPages"; icon: LucideIcon }[] =
  [
    { key: "http", icon: ActivityIcon },
    { key: "keyword", icon: TextSearchIcon },
    { key: "heartbeat", icon: HeartPulseIcon },
    { key: "alerts", icon: BellRingIcon },
    { key: "incidents", icon: SirenIcon },
    { key: "statusPages", icon: GlobeIcon },
  ];

const STEPS = ["add", "alert", "share"] as const;

const TEAM: {
  key: "roles" | "organizations" | "twoFactor" | "audit" | "privacy" | "languages";
  icon: LucideIcon;
}[] = [
  { key: "roles", icon: UsersIcon },
  { key: "organizations", icon: Building2Icon },
  { key: "twoFactor", icon: KeyRoundIcon },
  { key: "audit", icon: ScrollTextIcon },
  { key: "privacy", icon: FileDownIcon },
  { key: "languages", icon: LanguagesIcon },
];

const STATUS_POINTS = ["live", "history", "branding"] as const;

export default async function LandingPage() {
  const t = await getTranslations("marketing");
  const signedIn = (await cookies()).has(SESSION_COOKIE);
  const plans = await getPublicPlans(await getLocale());

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 bg-[linear-gradient(to_right,var(--color-border)_1px,transparent_1px),linear-gradient(to_bottom,var(--color-border)_1px,transparent_1px)] mask-[radial-gradient(ellipse_at_top,black_20%,transparent_70%)] bg-size-[48px_48px] opacity-60"
        />
        <div className="mx-auto grid max-w-6xl gap-14 px-4 pt-16 pb-24 sm:px-6 sm:pt-24 md:pb-32">
          <div className="mx-auto grid max-w-3xl justify-items-center gap-6 text-center">
            <Link
              href="/features"
              className="inline-flex items-center gap-2 rounded-full border bg-background px-3 py-1 text-xs font-medium text-muted-foreground shadow-xs transition-colors hover:text-foreground"
            >
              <span className="size-1.5 rounded-full bg-up" aria-hidden="true" />
              {t("hero.badge")}
              <ArrowRightIcon className="size-3" aria-hidden="true" />
            </Link>
            <h1 className="text-4xl font-semibold tracking-tight text-balance sm:text-5xl lg:text-6xl">
              {t("hero.title")}
            </h1>
            <p className="max-w-2xl text-lg text-pretty text-muted-foreground">
              {t("hero.description", { app: APP_NAME })}
            </p>
            <div className="flex w-full flex-col justify-center gap-3 sm:w-auto sm:flex-row">
              <Button size="lg" asChild>
                <Link href={signedIn ? "/dashboard" : "/register"}>
                  {signedIn ? t("nav.dashboard") : t("hero.primary")}
                  <ArrowRightIcon />
                </Link>
              </Button>
              <Button size="lg" variant="outline" asChild>
                <Link href="#pricing">{t("hero.secondary")}</Link>
              </Button>
            </div>
            <p className="text-sm text-muted-foreground">{t("hero.note")}</p>
          </div>
          <div className="mx-auto w-full max-w-5xl">
            <ProductPreview />
          </div>
        </div>
      </section>

      {/* Features */}
      <section aria-labelledby="features" className="border-t bg-muted/30">
        <div className="mx-auto grid max-w-6xl gap-12 px-4 py-20 sm:px-6 sm:py-24">
          <SectionHeading
            id="features"
            eyebrow={t("features.eyebrow")}
            title={t("features.title")}
            description={t("features.description")}
          />
          <ul className="grid gap-px overflow-hidden rounded-2xl border bg-border sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map(({ key, icon: Icon }) => (
              <li key={key} className="grid content-start gap-3 bg-background p-6 sm:p-8">
                <span className="flex size-10 items-center justify-center rounded-lg border bg-muted/50">
                  <Icon className="size-5" aria-hidden="true" />
                </span>
                <h3 className="font-semibold">{t(`features.items.${key}.title`)}</h3>
                <p className="text-sm text-pretty text-muted-foreground">{t(`features.items.${key}.description`)}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* How it works */}
      <section aria-labelledby="steps" className="mx-auto grid max-w-6xl gap-12 px-4 py-20 sm:px-6 sm:py-24">
        <SectionHeading id="steps" eyebrow={t("steps.eyebrow")} title={t("steps.title")} />
        <ol className="grid gap-8 md:grid-cols-3">
          {STEPS.map((key, index) => (
            <li key={key} className="grid content-start gap-3">
              <span className="flex size-9 items-center justify-center rounded-full bg-foreground text-sm font-semibold text-background tabular-nums">
                {index + 1}
              </span>
              <h3 className="text-lg font-semibold">{t(`steps.items.${key}.title`)}</h3>
              <p className="text-sm text-pretty text-muted-foreground">{t(`steps.items.${key}.description`)}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Status pages */}
      <section aria-labelledby="status-pages" className="border-y bg-muted/30">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-20 sm:px-6 sm:py-24 lg:grid-cols-2 lg:gap-16">
          <div className="grid gap-8">
            <SectionHeading
              id="status-pages"
              align="start"
              eyebrow={t("statusPage.eyebrow")}
              title={t("statusPage.title")}
              description={t("statusPage.description")}
            />
            <ul className="grid gap-3">
              {STATUS_POINTS.map((key) => (
                <li key={key} className="flex items-start gap-3 text-sm">
                  <CheckIcon className="mt-0.5 size-4 shrink-0 text-up" aria-hidden="true" />
                  {t(`statusPage.points.${key}`)}
                </li>
              ))}
            </ul>
          </div>
          <StatusPagePreview />
        </div>
      </section>

      <Customers />

      {/* Teams */}
      <section aria-labelledby="teams" className="mx-auto grid max-w-6xl gap-12 px-4 py-20 sm:px-6 sm:py-24">
        <SectionHeading
          id="teams"
          eyebrow={t("security.eyebrow")}
          title={t("security.title")}
          description={t("security.description")}
        />
        <ul className="grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
          {TEAM.map(({ key, icon: Icon }) => (
            <li key={key} className="flex gap-4">
              <Icon className="mt-0.5 size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
              <div className="grid gap-1">
                <h3 className="font-semibold">{t(`security.items.${key}.title`)}</h3>
                <p className="text-sm text-pretty text-muted-foreground">{t(`security.items.${key}.description`)}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      {/* Pricing */}
      <section id="pricing" aria-labelledby="pricing-title" className="scroll-mt-20 border-t bg-muted/30">
        <div className="mx-auto grid max-w-6xl gap-12 px-4 py-20 sm:px-6 sm:py-24">
          <SectionHeading
            id="pricing-title"
            eyebrow={t("pricing.eyebrow")}
            title={t("pricing.title")}
            description={t("pricing.description")}
          />
          {plans && plans.length > 0 ? (
            <PricingTable plans={plans} signedIn={signedIn} />
          ) : (
            <p className="mx-auto max-w-md text-center text-sm text-muted-foreground">{t("pricing.unavailable")}</p>
          )}
          <p className="text-center text-sm text-muted-foreground">
            <Link href="/pricing" className="font-medium text-foreground underline-offset-4 hover:underline">
              {t("pricing.seeAll")}
            </Link>
          </p>
        </div>
      </section>

      <Faq />
      <CallToAction signedIn={signedIn} />
    </>
  );
}
