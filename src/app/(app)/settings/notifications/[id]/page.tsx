import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { ChannelDetail } from "@/components/notification-channels/channel-detail";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("settings.nav");
  return { title: t("notifications") };
}

export default async function NotificationChannelPage({ params }: PageProps<"/settings/notifications/[id]">) {
  const { id } = await params;

  return <ChannelDetail id={id} />;
}
