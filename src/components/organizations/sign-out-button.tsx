"use client";

import { useTranslations } from "next-intl";

import { logout } from "@/lib/session-client";

export function SignOutButton() {
  const t = useTranslations("organizations.onboarding");

  return (
    <button
      type="button"
      className="font-medium text-foreground underline-offset-4 hover:underline"
      onClick={async () => {
        await logout();
        // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- a full load forgets the session
        window.location.assign("/login");
      }}
    >
      {t("signOut")}
    </button>
  );
}
