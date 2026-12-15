import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { McpSettings } from "@/components/settings/mcp-settings";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("settings.nav");
  return { title: t("mcp") };
}

export default function McpPage() {
  return <McpSettings />;
}
