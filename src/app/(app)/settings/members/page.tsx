import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { MembersSettings } from "@/components/settings/members-settings";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("settings.nav");
  return { title: t("members") };
}

export default function MembersSettingsPage() {
  return <MembersSettings />;
}
