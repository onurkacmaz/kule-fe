import { ArrowRight, CheckIcon } from "lucide-react";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";

import { CallToAction } from "@/components/marketing/call-to-action";
import { Customers } from "@/components/marketing/customers";
import { Faq } from "@/components/marketing/faq";
import { displayHeading, FrameMarks, FrameSection, pillButton } from "@/components/frame";
import { hasLocaleChoice } from "@/i18n/config";
import { HeartbeatSnippets } from "@/components/marketing/heartbeat-snippets";
import { McpExamples } from "@/components/marketing/mcp-examples";
import { TowerDiagram } from "@/components/marketing/kule-tower";
import { PricingTable } from "@/components/marketing/pricing-table";
import { SampleBars, sampleDays } from "@/components/marketing/sample-bars";
import { StatusPagePreview } from "@/components/marketing/status-page-preview";
import { Button } from "@/components/ui/button";
import { APP_NAME, SESSION_COOKIE } from "@/lib/config";
import { getLegalDetails } from "@/lib/legal";
import { getPublicPlans } from "@/lib/public-plans";
import { cn } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("marketing.meta");

  return { title: { absolute: t("title", { app: APP_NAME }) }, description: t("description") };
}

const FEATURES = ["http", "keyword", "heartbeat", "alerts", "incidents", "statusPages"] as const;
// The last cell names the languages only while there is a choice of them; it keeps the grid at six.
const TEAM = [
  "roles",
  "organizations",
  "twoFactor",
  "audit",
  "privacy",
  hasLocaleChoice ? "languages" : "signIn",
] as const;
const STATUS_POINTS = ["live", "history", "branding"] as const;

/** Each feature cell opens with a small picture of the data it deals in, not an icon. */
function FeatureSample({ feature }: { feature: (typeof FEATURES)[number] }) {
  const mono = "font-mono text-[12.5px] leading-6";

  switch (feature) {
    case "http":
      return (
        <p className={mono}>
          <span className="text-muted-foreground">GET</span> acme.com/health
          <br />
          <span className="text-up">200 OK</span> <span className="text-muted-foreground">· 94 ms</span>
        </p>
      );
    case "keyword":
      return (
        <p className={mono}>
          <span className="text-muted-foreground">&lt;h1&gt;</span>
          <mark className="rounded-[3px] bg-foreground/10 px-1 text-foreground">Order confirmed</mark>
          <span className="text-muted-foreground">&lt;/h1&gt;</span>
          <br />
          <span className="text-up">found</span> <span className="text-muted-foreground">· 1 match</span>
        </p>
      );
    case "heartbeat":
      // Pings arrive on schedule, then one is missing.
      return (
        <div className="flex h-12 items-end gap-[5px]" aria-hidden="true">
          {Array.from({ length: 22 }, (_, index) => (
            <span
              key={index}
              className={cn(
                "w-[3px] rounded-full",
                index === 17 ? "h-12 bg-down" : index > 17 ? "h-6 bg-foreground/15" : "h-6 bg-foreground/35",
              )}
            />
          ))}
        </div>
      );
    case "alerts":
      return (
        <p className={mono}>
          <span className="text-muted-foreground">POST</span> /hooks/kule
          <br />
          <span className="text-muted-foreground">X-Webhook-Signature: 9f2c4e…</span>
        </p>
      );
    case "incidents":
      return (
        <dl className={cn(mono, "grid grid-cols-[auto_1fr] gap-x-4")}>
          <dt className="text-muted-foreground tabular-nums">14:02</dt>
          <dd className="text-down">monitor.down</dd>
          <dt className="text-muted-foreground tabular-nums">14:05</dt>
          <dd>incident.acknowledged</dd>
          <dt className="text-muted-foreground tabular-nums">14:19</dt>
          <dd className="text-up">monitor.up</dd>
        </dl>
      );
    case "statusPages":
      return <SampleBars days={sampleDays([9], [21], 36)} className="h-12 w-full gap-[3px]" />;
  }
}

export default async function LandingPage() {
  const t = await getTranslations("marketing");
  const signedIn = (await cookies()).has(SESSION_COOKIE);
  const plans = await getPublicPlans(await getLocale());
  const { email } = await getLegalDetails();

  return (
    <>
      {/* Hero: the headline across the frame, the action beneath it, the tower standing on the rail. */}
      {/* It fills the first screen, up to a height past which the space above the tower would only be empty. */}
      <FrameSection marks={false} className="flex min-h-[min(calc(100svh-4rem),52rem)] flex-col border-t-0">
        <div className="grid gap-10 px-5 pt-14 pb-10 sm:px-10 sm:pt-16">
          <h1 className="max-w-[20ch] text-[2rem] leading-[1.04] font-semibold tracking-[-0.045em] text-balance min-[420px]:text-[2.5rem] sm:text-6xl lg:text-[4.75rem]">
            {t("hero.title")}
          </h1>
          <div className="grid gap-5 border-y border-up/30 bg-up/5 px-5 py-5 sm:grid-cols-[minmax(0,1.2fr)_minmax(15rem,0.8fr)] sm:items-center sm:px-6">
            <div className="grid gap-2">
              <p className="flex items-center gap-2 text-xs font-medium tracking-[0.12em] text-up">
                <span aria-hidden="true" className="size-2 rounded-full bg-up" />
                {t("hero.mcpEyebrow")}
              </p>
              <h2 className="text-xl font-semibold tracking-tight sm:text-2xl">{t("hero.mcpTitle")}</h2>
              <p className="max-w-2xl text-sm text-pretty text-muted-foreground">{t("hero.mcpDescription")}</p>
            </div>
            <div className="grid gap-3 border-t pt-4 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-6">
              <p className="font-mono text-sm leading-relaxed text-foreground">“{t("hero.mcpPrompt")}”</p>
              <Link
                href="#mcp"
                className="inline-flex w-fit items-center gap-2 text-sm font-medium underline-offset-4 hover:underline"
              >
                {t("hero.mcpLink")}
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
          <div className="grid gap-8 md:grid-cols-[minmax(0,34rem)_1fr] md:items-end">
            <p className="text-lg text-pretty text-muted-foreground">{t("hero.description", { app: APP_NAME })}</p>
            <div className="grid justify-items-start gap-3 md:justify-items-end">
              <Button size="lg" asChild className={pillButton}>
                <Link href={signedIn ? "/dashboard" : "/register"}>
                  {signedIn ? t("nav.dashboard") : t("hero.primary")}
                </Link>
              </Button>
              <p className="text-sm text-muted-foreground">{t("hero.note")}</p>
            </div>
          </div>
        </div>
        <div className="relative flex flex-1 flex-col border-t">
          <FrameMarks />
          <TowerDiagram />
        </div>
      </FrameSection>

      {/* What it checks: one cell per feature, each with the data it deals in. */}
      <FrameSection aria-labelledby="features">
        <div className="grid gap-6 px-5 py-14 sm:px-10 sm:py-20 md:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] md:items-end md:gap-16">
          <h2 id="features" className={displayHeading}>
            {t("features.title")}
          </h2>
          <p className="max-w-md text-pretty text-muted-foreground">{t("features.description")}</p>
        </div>
        <ul className="grid gap-px border-t bg-border bg-clip-padding sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((key) => (
            <li key={key} className="grid grid-rows-[3rem_auto] content-start gap-8 bg-background p-6 sm:p-8">
              <div className="flex items-end" aria-hidden="true">
                <FeatureSample feature={key} />
              </div>
              <div className="grid gap-1.5">
                <h3 className="font-medium">{t(`features.items.${key}.title`)}</h3>
                <p className="text-sm text-pretty text-muted-foreground">{t(`features.items.${key}.description`)}</p>
              </div>
            </li>
          ))}
        </ul>
      </FrameSection>

      {/* Heartbeats: the one line a scheduled job needs. */}
      <FrameSection aria-labelledby="heartbeat">
        <div className="grid gap-10 px-5 py-14 sm:px-10 sm:py-20 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] lg:gap-16">
          <div className="grid content-start gap-5">
            <h2 id="heartbeat" className={displayHeading}>
              {t("heartbeat.title")}
            </h2>
            <p className="max-w-md text-pretty text-muted-foreground">{t("heartbeat.description")}</p>
            <p className="max-w-md text-sm text-pretty text-muted-foreground">
              {t.rich("heartbeat.note", {
                code: (chunks) => <code className="font-mono text-[13px] text-foreground">{chunks}</code>,
              })}
            </p>
          </div>
          <HeartbeatSnippets label={t("heartbeat.label")} />
        </div>
      </FrameSection>

      {/* MCP: what an assistant can ask Kule, in the same list form as the data above. */}
      <FrameSection aria-labelledby="mcp">
        <div className="grid gap-6 px-5 py-14 sm:px-10 sm:py-20 md:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] md:items-end md:gap-16">
          <h2 id="mcp" className={displayHeading}>
            {t("mcp.title")}
          </h2>
          <div className="grid max-w-md gap-3">
            <p className="text-pretty text-muted-foreground">{t("mcp.description")}</p>
            <p className="text-sm text-pretty text-muted-foreground">{t("mcp.availability")}</p>
          </div>
        </div>
        <div className="px-5 pb-14 sm:px-10 sm:pb-20">
          <McpExamples />
        </div>
      </FrameSection>

      {/* Status pages */}
      <FrameSection aria-labelledby="status-pages">
        <div className="grid gap-6 px-5 pt-14 sm:px-10 sm:pt-20 md:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] md:items-end md:gap-16">
          <h2 id="status-pages" className={displayHeading}>
            {t("statusPage.title")}
          </h2>
          <div className="grid gap-5">
            <p className="max-w-md text-pretty text-muted-foreground">{t("statusPage.description")}</p>
            <ul className="grid gap-2.5">
              {STATUS_POINTS.map((key) => (
                <li key={key} className="flex items-start gap-3 text-sm">
                  <CheckIcon className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                  {t(`statusPage.points.${key}`)}
                </li>
              ))}
            </ul>
          </div>
        </div>
        {/* A status page is a wide, quiet page; it gets the frame's full width. */}
        <div className="px-5 pt-10 pb-14 sm:px-10 sm:pb-20">
          <StatusPagePreview />
        </div>
      </FrameSection>

      <Customers />

      {/* Teams */}
      <FrameSection aria-labelledby="teams">
        <div className="grid gap-6 px-5 py-14 sm:px-10 sm:py-20 md:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] md:items-end md:gap-16">
          <h2 id="teams" className={displayHeading}>
            {t("security.title")}
          </h2>
          <p className="max-w-md text-pretty text-muted-foreground">{t("security.description")}</p>
        </div>
        <ul className="grid gap-px border-t bg-border bg-clip-padding sm:grid-cols-2 lg:grid-cols-3">
          {TEAM.map((key) => (
            <li key={key} className="grid content-start gap-1.5 bg-background p-6 sm:p-8">
              <h3 className="font-medium">{t(`security.items.${key}.title`)}</h3>
              <p className="text-sm text-pretty text-muted-foreground">{t(`security.items.${key}.description`)}</p>
            </li>
          ))}
        </ul>
      </FrameSection>

      {/* Pricing */}
      <FrameSection id="pricing" aria-labelledby="pricing-title" className="scroll-mt-16">
        <div className="grid gap-6 px-5 py-14 sm:px-10 sm:py-20 md:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] md:items-end md:gap-16">
          <h2 id="pricing-title" className={displayHeading}>
            {t("pricing.title")}
          </h2>
          <p className="max-w-md text-pretty text-muted-foreground">{t("pricing.description")}</p>
        </div>
        {plans && plans.length > 0 ? (
          <PricingTable plans={plans} signedIn={signedIn} contactEmail={email} />
        ) : (
          <p className="border-t px-5 py-14 text-center text-sm text-muted-foreground sm:px-10">
            {t("pricing.unavailable")}
          </p>
        )}
        <p className="border-t px-5 py-5 text-sm text-muted-foreground sm:px-10">
          <Link href="/pricing" className="font-medium text-foreground transition-colors hover:text-muted-foreground">
            {t("pricing.seeAll")}
          </Link>
        </p>
      </FrameSection>

      <Faq />
      <CallToAction signedIn={signedIn} />
    </>
  );
}
