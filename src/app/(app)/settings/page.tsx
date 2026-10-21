import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { GeneralSettings } from "@/components/settings/general-settings";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("settings.nav");
  return { title: t("general") };
}

export default function GeneralSettingsPage() {
  return <GeneralSettings />;
}
