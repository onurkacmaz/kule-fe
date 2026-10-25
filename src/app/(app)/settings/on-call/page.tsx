import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { OnCallSettings } from "@/components/on-call/on-call-settings";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("settings.nav");
  return { title: t("onCall") };
}

export default function OnCallPage() {
  return <OnCallSettings />;
}
