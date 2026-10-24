import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { ChannelForm } from "@/components/notification-channels/channel-form";
import { MANAGE_ALERTING } from "@/components/notification-channels/channels-list";
import { PermissionOnly } from "@/components/settings/permission-only";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("notificationChannels.form");
  return { title: t("createTitle") };
}

export default function NewNotificationChannelPage() {
  return (
    <PermissionOnly permission={MANAGE_ALERTING}>
      <ChannelForm />
    </PermissionOnly>
  );
}
