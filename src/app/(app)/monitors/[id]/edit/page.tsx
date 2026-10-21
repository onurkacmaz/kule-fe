import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { EditMonitor } from "@/components/monitors/monitor-form";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("monitors.form");
  return { title: t("editTitle") };
}

export default async function EditMonitorPage({ params }: PageProps<"/monitors/[id]/edit">) {
  const { id } = await params;

  return <EditMonitor id={id} />;
}
