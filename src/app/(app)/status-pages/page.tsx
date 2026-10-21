import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { StatusPagesView } from "@/components/status-pages/status-pages-view";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("statusPages");
  return { title: t("title") };
}

export default function StatusPagesPage() {
  return <StatusPagesView />;
}
