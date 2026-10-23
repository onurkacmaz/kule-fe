import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { LegalPage } from "@/components/marketing/legal-page";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("legal.privacy");

  return { title: t("title"), description: t("description") };
}

export default function Page() {
  return <LegalPage document="privacy" />;
}
