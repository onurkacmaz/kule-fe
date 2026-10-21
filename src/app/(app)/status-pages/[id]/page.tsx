import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { EditStatusPage } from "@/components/status-pages/status-page-form";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("statusPages.form");
  return { title: t("editTitle") };
}

export default async function StatusPageEditPage({ params }: PageProps<"/status-pages/[id]">) {
  const { id } = await params;

  return <EditStatusPage id={id} />;
}
