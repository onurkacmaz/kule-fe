import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { MonitorDetail } from "@/components/monitors/monitor-detail";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("monitors");
  return { title: t("title") };
}

export default async function MonitorPage({ params }: PageProps<"/monitors/[id]">) {
  const { id } = await params;

  return <MonitorDetail id={id} />;
}
