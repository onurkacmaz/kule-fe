import { PlusIcon } from "lucide-react";
import { getTranslations } from "next-intl/server";

import { SectionHeading } from "@/components/marketing/section-heading";

const QUESTIONS = ["card", "interval", "falseAlarms", "change", "heartbeat", "team"] as const;

export async function Faq() {
  const t = await getTranslations("marketing.faq");

  return (
    <section aria-labelledby="faq" className="mx-auto grid max-w-3xl gap-10 px-4 py-20 sm:px-6 sm:py-24">
      <SectionHeading id="faq" title={t("title")} />
      <div className="divide-y rounded-xl border bg-card">
        {QUESTIONS.map((key) => (
          <details key={key} className="group px-5 [&_summary::-webkit-details-marker]:hidden">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 text-left font-medium focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none">
              {t(`items.${key}.question`)}
              <PlusIcon
                className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-45"
                aria-hidden="true"
              />
            </summary>
            <p className="pb-5 text-sm text-pretty text-muted-foreground">{t(`items.${key}.answer`)}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
