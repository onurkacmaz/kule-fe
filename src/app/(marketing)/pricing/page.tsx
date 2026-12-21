import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";

import { CallToAction } from "@/components/marketing/call-to-action";
import { Faq } from "@/components/marketing/faq";
import { FrameSection } from "@/components/frame";
import { PricingTable } from "@/components/marketing/pricing-table";
import { SESSION_COOKIE } from "@/lib/config";
import { getLegalDetails } from "@/lib/legal";
import { getPublicPlans } from "@/lib/public-plans";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("marketing.pricingPage");

  return { title: t("title"), description: t("description") };
}

export default async function PricingPage() {
  const t = await getTranslations("marketing");
  const signedIn = (await cookies()).has(SESSION_COOKIE);
  const plans = await getPublicPlans(await getLocale());
  const { email } = await getLegalDetails();

  return (
    <>
      <FrameSection marks={false} className="border-t-0">
        <div className="grid gap-5 px-5 pt-16 pb-14 sm:px-10 sm:pt-24 sm:pb-20">
          <h1 className="text-[2.5rem] leading-[1.02] font-semibold tracking-[-0.045em] sm:text-6xl">
            {t("pricing.title")}
          </h1>
          <p className="max-w-xl text-lg text-pretty text-muted-foreground">{t("pricingPage.description")}</p>
        </div>
        {plans && plans.length > 0 ? (
          <PricingTable plans={plans} signedIn={signedIn} contactEmail={email} />
        ) : (
          <p className="border-t px-5 py-14 text-center text-sm text-muted-foreground sm:px-10">
            {t("pricing.unavailable")}
          </p>
        )}
        <p className="border-t px-5 py-5 text-sm text-pretty text-muted-foreground sm:px-10">
          {t("pricingPage.mcpNote")}
        </p>
        <p className="border-t px-5 py-5 text-sm text-pretty text-muted-foreground sm:px-10">
          {t.rich("pricingPage.openSourceNote", {
            link: (chunks) => (
              <Link
                href="/open-source"
                className="font-medium text-foreground transition-colors hover:text-muted-foreground"
              >
                {chunks}
              </Link>
            ),
          })}
        </p>
        <p className="border-t px-5 py-5 text-xs text-pretty text-muted-foreground sm:px-10">{t("pricing.note")}</p>
      </FrameSection>
      <Faq />
      <CallToAction signedIn={signedIn} />
    </>
  );
}
