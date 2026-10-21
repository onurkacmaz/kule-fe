import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { PrivacySettings } from "@/components/settings/privacy-settings";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("settings.nav");
  return { title: t("privacy") };
}

export default function PrivacySettingsPage() {
  return <PrivacySettings />;
}
