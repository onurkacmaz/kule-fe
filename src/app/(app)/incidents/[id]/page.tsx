import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { IncidentDetail } from "@/components/incidents/incident-detail";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("incidents.detail");
  return { title: t("title") };
}

export default async function IncidentPage({ params }: PageProps<"/incidents/[id]">) {
  const { id } = await params;

  return <IncidentDetail id={id} />;
}
