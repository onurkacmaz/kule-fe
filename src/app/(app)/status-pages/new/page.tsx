import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { StatusPageForm } from "@/components/status-pages/status-page-form";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("statusPages.form");
  return { title: t("createTitle") };
}

export default function NewStatusPagePage() {
  return <StatusPageForm />;
}
