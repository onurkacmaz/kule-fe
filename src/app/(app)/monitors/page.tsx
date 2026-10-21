import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { MonitorsView } from "@/components/monitors/monitors-view";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("monitors");
  return { title: t("title") };
}

export default function MonitorsPage() {
  return <MonitorsView />;
}
