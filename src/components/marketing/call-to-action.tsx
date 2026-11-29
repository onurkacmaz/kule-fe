import Link from "next/link";
import { getTranslations } from "next-intl/server";

import { displayHeading, FrameSection, pillButton } from "@/components/marketing/frame";
import { Button } from "@/components/ui/button";

/** The last frame before the footer: the promise on the left, the one action on the right. */
export async function CallToAction({ signedIn }: { signedIn: boolean }) {
  const t = await getTranslations("marketing");

  return (
    <FrameSection aria-labelledby="cta">
      <div className="grid gap-8 px-5 py-16 sm:px-10 sm:py-24 md:grid-cols-[minmax(0,1fr)_auto] md:items-end md:gap-16">
        <div className="grid max-w-2xl gap-4">
          <h2 id="cta" className={displayHeading}>
            {t("cta.title")}
          </h2>
          <p className="text-pretty text-muted-foreground">{t("cta.description")}</p>
        </div>
        <Button size="lg" asChild className={`${pillButton} justify-self-start`}>
          <Link href={signedIn ? "/dashboard" : "/register"}>{signedIn ? t("nav.dashboard") : t("cta.primary")}</Link>
        </Button>
      </div>
    </FrameSection>
  );
}
