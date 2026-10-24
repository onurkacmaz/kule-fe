import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { ChannelsList } from "@/components/notification-channels/channels-list";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("settings.nav");
  return { title: t("notifications") };
}

export default function NotificationChannelsPage() {
  return <ChannelsList />;
}
