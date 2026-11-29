import { getTranslations } from "next-intl/server";

import { PageHeader } from "@/components/page-header";
import { SettingsNav } from "@/components/settings/settings-nav";

export default async function SettingsLayout({ children }: LayoutProps<"/settings">) {
  const t = await getTranslations("settings");

  return (
    <>
      <PageHeader title={t("title")} description={t("description")} />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[11rem_minmax(0,1fr)] lg:gap-10">
        {/* Sticks 24px below the app's sticky tab bar (44px tall plus its 1px rule). */}
        <aside className="min-w-0 lg:sticky lg:top-[calc(2.75rem_+_1px_+_1.5rem)] lg:self-start">
          <SettingsNav />
        </aside>
        <div className="min-w-0">{children}</div>
      </div>
    </>
  );
}
