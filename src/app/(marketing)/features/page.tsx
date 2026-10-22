import { ActivityIcon, BellRingIcon, CheckIcon, GlobeIcon, type LucideIcon, UsersIcon } from "lucide-react";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import { getMessages, getTranslations } from "next-intl/server";

import { CallToAction } from "@/components/marketing/call-to-action";
import { SectionHeading } from "@/components/marketing/section-heading";
import { SESSION_COOKIE } from "@/lib/config";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("marketing.featuresPage");

  return { title: t("title"), description: t("description") };
}

const SECTIONS: { key: "monitoring" | "alerting" | "status" | "team"; icon: LucideIcon }[] = [
  { key: "monitoring", icon: ActivityIcon },
  { key: "alerting", icon: BellRingIcon },
  { key: "status", icon: GlobeIcon },
  { key: "team", icon: UsersIcon },
];

export default async function FeaturesPage() {
  const t = await getTranslations("marketing.featuresPage");
  const { sections } = (await getMessages()).marketing.featuresPage;
  const signedIn = (await cookies()).has(SESSION_COOKIE);

  return (
    <>
      <section className="border-b bg-muted/30">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <div className="mx-auto grid max-w-2xl gap-4 text-center">
            <h1 className="text-4xl font-semibold tracking-tight text-balance sm:text-5xl">{t("title")}</h1>
            <p className="text-lg text-pretty text-muted-foreground">{t("description")}</p>
          </div>
        </div>
      </section>

      <div className="mx-auto grid max-w-6xl gap-4 px-4 py-16 sm:px-6 sm:py-20">
        {SECTIONS.map(({ key, icon: Icon }) => {
          // The points are listed in the order of the messages file.
          const points = Object.values(sections[key].points);

          return (
            <section
              key={key}
              aria-labelledby={`feature-${key}`}
              className="grid gap-8 rounded-2xl border bg-card p-6 sm:p-10 lg:grid-cols-[1fr_1.1fr] lg:gap-16"
            >
              <div className="grid content-start gap-5">
                <span className="flex size-11 items-center justify-center rounded-lg border bg-muted/50">
                  <Icon className="size-5" aria-hidden="true" />
                </span>
                <SectionHeading
                  id={`feature-${key}`}
                  align="start"
                  title={t(`sections.${key}.title`)}
                  description={t(`sections.${key}.description`)}
                  className="[&_h2]:text-2xl sm:[&_h2]:text-3xl"
                />
              </div>
              <ul className="grid content-center gap-4">
                {points.map((point) => (
                  <li key={point} className="flex items-start gap-3">
                    <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-up/15 text-up">
                      <CheckIcon className="size-3" aria-hidden="true" />
                    </span>
                    <span className="text-sm sm:text-base">{point}</span>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>

      <CallToAction signedIn={signedIn} />
    </>
  );
}
