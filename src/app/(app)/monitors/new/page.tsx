import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { MonitorForm } from "@/components/monitors/monitor-form";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("monitors.form");
  return { title: t("createTitle") };
}

export default function NewMonitorPage() {
  return <MonitorForm />;
}
