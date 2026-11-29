import { CheckIcon } from "lucide-react";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import { getMessages, getTranslations } from "next-intl/server";

import { CallToAction } from "@/components/marketing/call-to-action";
import { displayHeading, FrameSection } from "@/components/marketing/frame";
import { SESSION_COOKIE } from "@/lib/config";
import { cn } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("marketing.featuresPage");

  return { title: t("title"), description: t("description") };
}

const SECTIONS = ["monitoring", "alerting", "status", "team"] as const;

export default async function FeaturesPage() {
  const t = await getTranslations("marketing.featuresPage");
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

        return (
          <FrameSection key={key} aria-labelledby={`feature-${key}`}>
            <div className="grid gap-8 px-5 py-14 sm:px-10 sm:py-20 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] lg:gap-16">
              <div className="grid content-start gap-4">
                <h2 id={`feature-${key}`} className={cn(displayHeading, "lg:text-[2.5rem]")}>
                  {t(`sections.${key}.title`)}
                </h2>
                <p className="max-w-md text-pretty text-muted-foreground">{t(`sections.${key}.description`)}</p>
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

      <CallToAction signedIn={signedIn} />
    </>
  );
}
