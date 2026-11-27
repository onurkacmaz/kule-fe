import type { MetadataRoute } from "next";
import { getTranslations } from "next-intl/server";

import { APP_NAME } from "@/lib/config";

/**
 * The manifest that makes Kule installable, so push notifications can reach
 * the phone (iOS only allows push for an app installed from here).
 */
export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const t = await getTranslations("common");

  return {
    name: APP_NAME,
    short_name: APP_NAME,
    description: t("appDescription"),
    start_url: "/dashboard",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#ffffff",
    icons: [
      { src: "/icons/kule-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/kule-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/kule-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
