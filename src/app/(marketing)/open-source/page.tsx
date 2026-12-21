import { CheckIcon } from "lucide-react";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import { getMessages, getTranslations } from "next-intl/server";

import { GithubMark } from "@/components/auth/provider-marks";
import { displayHeading, FrameSection, pillButton } from "@/components/frame";
import { CallToAction } from "@/components/marketing/call-to-action";
import { ArrowUpRight } from "@/components/marketing/nav-icons";
import { SelfHostSnippet } from "@/components/marketing/self-host-snippet";
import { Button } from "@/components/ui/button";
import { GITHUB_URL, GITHUB_WEB_URL, SESSION_COOKIE } from "@/lib/config";
import { cn } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("marketing.openSourcePage");

  return { title: t("title"), description: t("description") };
}

/** The rows of the hosted versus self-hosted table, in the order of the messages file. */
const COMPARISON = ["limits", "interval", "history", "domains", "mcp", "sms", "upkeep", "price"] as const;

const REPOSITORIES = [
  { key: "api", name: "onurkacmaz/kule", href: GITHUB_URL },
  { key: "web", name: "onurkacmaz/kule-fe", href: GITHUB_WEB_URL },
] as const;

const INVOLVED = [
  { key: "issues", href: `${GITHUB_URL}/issues/new/choose` },
  { key: "contributing", href: `${GITHUB_URL}/blob/main/CONTRIBUTING.md` },
  { key: "security", href: `${GITHUB_URL}/security/advisories/new` },
  { key: "license", href: `${GITHUB_URL}/blob/main/LICENSE` },
] as const;

const focusRing = "focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none";
const external = { target: "_blank", rel: "noopener noreferrer" } as const;

export default async function OpenSourcePage() {
  const t = await getTranslations("marketing.openSourcePage");
  const { requirements } = (await getMessages()).marketing.openSourcePage.selfHost;
  const signedIn = (await cookies()).has(SESSION_COOKIE);

  return (
    <>
      <FrameSection marks={false} className="border-t-0">
        <div className="grid gap-5 px-5 pt-16 pb-14 sm:px-10 sm:pt-24 sm:pb-20">
          <h1 className="text-[2.5rem] leading-[1.02] font-semibold tracking-[-0.045em] sm:text-6xl">{t("title")}</h1>
          <p className="max-w-xl text-lg text-pretty text-muted-foreground">{t("description")}</p>
          <Button size="lg" asChild className={cn(pillButton, "mt-3 justify-self-start")}>
            <a href={GITHUB_URL} {...external}>
              <GithubMark className="size-4" />
              {t("github")}
            </a>
          </Button>
        </div>
      </FrameSection>

      <FrameSection aria-labelledby="self-host">
        <div className="grid gap-8 px-5 py-14 sm:px-10 sm:py-20 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:gap-16">
          <div className="grid content-start gap-4">
            <h2 id="self-host" className={cn(displayHeading, "lg:text-[2.5rem]")}>
              {t("selfHost.title")}
            </h2>
            <p className="max-w-md text-pretty text-muted-foreground">{t("selfHost.description")}</p>
            <ul className="mt-2 grid max-w-md divide-y border-y">
              {Object.entries(requirements).map(([key, requirement]) => (
                <li key={key} className="flex items-start gap-3 py-3 text-sm">
                  <CheckIcon className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                  {requirement}
                </li>
              ))}
            </ul>
            <a
              href={`${GITHUB_URL}/blob/main/docs/SELF_HOSTING.md`}
              {...external}
              className={cn(
                "group/guide mt-3 inline-flex w-fit items-center gap-1.5 rounded-md font-medium",
                focusRing,
              )}
            >
              {t("selfHost.guide")}
              <ArrowUpRight className="text-muted-foreground transition-transform duration-300 group-hover/guide:translate-x-0.5 group-hover/guide:-translate-y-0.5" />
            </a>
          </div>
          <SelfHostSnippet
            label={t("selfHost.snippetLabel")}
            steps={{ get: t("selfHost.steps.get"), start: t("selfHost.steps.start") }}
          />
        </div>
      </FrameSection>

      <FrameSection aria-labelledby="compare">
        <div className="grid gap-4 px-5 pt-14 pb-8 sm:px-10 sm:pt-20">
          <h2 id="compare" className={cn(displayHeading, "lg:text-[2.5rem]")}>
            {t("compare.title")}
          </h2>
          <p className="max-w-xl text-pretty text-muted-foreground">{t("compare.description")}</p>
        </div>
        {/* Three columns from sm up; on a phone each row puts its label above the two values, so both stay in view. */}
        <div role="table" aria-labelledby="compare" className="border-t text-sm">
          <div role="row" className="grid grid-cols-2 border-b sm:grid-cols-[34fr_33fr_33fr]">
            <span aria-hidden="true" className="hidden sm:block" />
            <span role="columnheader" className="px-5 py-4 font-medium sm:px-5">
              {t("compare.hosted")}
            </span>
            <span role="columnheader" className="px-5 py-4 font-medium sm:pr-10">
              {t("compare.selfHosted")}
            </span>
          </div>
          <div className="divide-y">
            {COMPARISON.map((row) => (
              <div key={row} role="row" className="grid grid-cols-2 sm:grid-cols-[34fr_33fr_33fr]">
                <span
                  role="rowheader"
                  className="col-span-2 px-5 pt-4 text-muted-foreground sm:col-span-1 sm:px-10 sm:py-4"
                >
                  {t(`compare.rows.${row}.label`)}
                </span>
                <span role="cell" className="px-5 pt-1.5 pb-4 sm:py-4">
                  {t(`compare.rows.${row}.hosted`)}
                </span>
                <span role="cell" className="px-5 pt-1.5 pb-4 sm:py-4 sm:pr-10">
                  {t(`compare.rows.${row}.selfHosted`)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </FrameSection>

      <FrameSection aria-labelledby="code">
        <div className="grid gap-8 px-5 py-14 sm:px-10 sm:py-20 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:gap-16">
          <div className="grid content-start gap-4">
            <h2 id="code" className={cn(displayHeading, "lg:text-[2.5rem]")}>
              {t("code.title")}
            </h2>
            <p className="max-w-md text-pretty text-muted-foreground">{t("code.description")}</p>
          </div>
          <div className="grid content-start gap-10">
            <ul className="grid divide-y border-y">
              {REPOSITORIES.map((repository) => (
                <li key={repository.key}>
                  <a
                    href={repository.href}
                    {...external}
                    className={cn("group/repo flex items-start gap-3 py-4 transition-colors", focusRing)}
                  >
                    <GithubMark className="mt-0.5 size-4 shrink-0" />
                    <span className="grid min-w-0 flex-1 gap-1">
                      <span className="font-mono text-sm font-medium">{repository.name}</span>
                      <span className="text-sm text-pretty text-muted-foreground">
                        {t(`code.repositories.${repository.key}`)}
                      </span>
                    </span>
                    <ArrowUpRight className="mt-1 text-muted-foreground transition-transform duration-300 group-hover/repo:translate-x-0.5 group-hover/repo:-translate-y-0.5" />
                  </a>
                </li>
              ))}
            </ul>
            <div className="grid gap-3">
              <h3 className="text-sm font-medium">{t("code.involved.title")}</h3>
              <ul className="grid gap-2 text-sm text-muted-foreground">
                {INVOLVED.map((link) => (
                  <li key={link.key}>
                    <a
                      href={link.href}
                      {...external}
                      className={cn("rounded-sm transition-colors hover:text-foreground", focusRing)}
                    >
                      {t(`code.involved.links.${link.key}`)}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </FrameSection>

      <CallToAction signedIn={signedIn} />
    </>
  );
}
