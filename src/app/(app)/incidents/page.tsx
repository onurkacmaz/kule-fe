import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { IncidentsView } from "@/components/incidents/incidents-view";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("incidents");
  return { title: t("title") };
}

export default function IncidentsPage() {
  return <IncidentsView />;
}
