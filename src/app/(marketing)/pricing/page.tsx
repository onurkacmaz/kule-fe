import type { Metadata } from "next";
import { cookies } from "next/headers";
import { getLocale, getTranslations } from "next-intl/server";

import { CallToAction } from "@/components/marketing/call-to-action";
import { Faq } from "@/components/marketing/faq";
import { PricingTable } from "@/components/marketing/pricing-table";
import { SESSION_COOKIE } from "@/lib/config";
import { getPublicPlans } from "@/lib/public-plans";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("marketing.pricingPage");

  return { title: t("title"), description: t("description") };
}

export default async function PricingPage() {
  const t = await getTranslations("marketing");
  const signedIn = (await cookies()).has(SESSION_COOKIE);
  const plans = await getPublicPlans(await getLocale());

  return (
    <>
      <section className="border-b bg-muted/30">
        <div className="mx-auto grid max-w-6xl gap-12 px-4 py-16 sm:px-6 sm:py-20">
          <div className="mx-auto grid max-w-2xl gap-4 text-center">
            <h1 className="text-4xl font-semibold tracking-tight text-balance sm:text-5xl">{t("pricing.title")}</h1>
            <p className="text-lg text-pretty text-muted-foreground">{t("pricingPage.description")}</p>
          </div>
          {plans && plans.length > 0 ? (
            <PricingTable plans={plans} signedIn={signedIn} />
          ) : (
            <p className="mx-auto max-w-md text-center text-sm text-muted-foreground">{t("pricing.unavailable")}</p>
          )}
          <p className="mx-auto max-w-xl text-center text-xs text-pretty text-muted-foreground">{t("pricing.note")}</p>
        </div>
      </section>
      <Faq />
      <CallToAction signedIn={signedIn} />
    </>
  );
}
