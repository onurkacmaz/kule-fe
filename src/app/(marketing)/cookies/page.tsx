import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { CookieTable } from "@/components/marketing/cookie-table";
import { LegalPage } from "@/components/marketing/legal-page";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("legal.cookies");

  return { title: t("title"), description: t("description") };
}

export default function Page() {
  return (
    <LegalPage document="cookies">
      <CookieTable />
    </LegalPage>
  );
}
