import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { ContactDetails } from "@/components/marketing/legal-page";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("legal.contact");

  return { title: t("title"), description: t("description") };
}

export default async function ContactPage() {
  const t = await getTranslations("legal.contact");

  return (
    <>
      <section className="border-b bg-muted/30">
        <div className="mx-auto grid max-w-3xl gap-3 px-4 py-14 sm:px-6 sm:py-16">
          <h1 className="text-4xl font-semibold tracking-tight text-balance">{t("title")}</h1>
          <p className="text-lg text-pretty text-muted-foreground">{t("description")}</p>
        </div>
      </section>
      <div className="mx-auto grid max-w-3xl gap-6 px-4 py-12 sm:px-6 sm:py-16">
        <p className="text-sm leading-relaxed text-pretty sm:text-base">{t("body")}</p>
        <ContactDetails />
      </div>
    </>
  );
}
