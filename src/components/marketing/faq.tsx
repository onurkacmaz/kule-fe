import { PlusIcon } from "lucide-react";
import { getTranslations } from "next-intl/server";

import { displayHeading, FrameSection } from "@/components/marketing/frame";

const QUESTIONS = ["card", "interval", "falseAlarms", "change", "heartbeat", "team"] as const;

export async function Faq() {
  const t = await getTranslations("marketing.faq");

  return (
    <FrameSection aria-labelledby="faq">
      <div className="grid gap-8 px-5 py-14 sm:px-10 sm:py-20 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)] lg:gap-16">
        <h2 id="faq" className={`${displayHeading} lg:sticky lg:top-24 lg:self-start`}>
          {t("title")}
        </h2>
        <div className="divide-y border-y">
          {QUESTIONS.map((key) => (
            <details key={key} className="group [&_summary::-webkit-details-marker]:hidden">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 text-left font-medium transition-colors outline-none hover:text-muted-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50">
                {t(`items.${key}.question`)}
                <PlusIcon
                  className="size-4 shrink-0 text-muted-foreground transition-transform duration-200 group-open:rotate-45"
                  aria-hidden="true"
                />
              </summary>
              <p className="max-w-2xl pb-6 text-pretty text-muted-foreground">{t(`items.${key}.answer`)}</p>
            </details>
          ))}
        </div>
      </div>
    </FrameSection>
  );
}
