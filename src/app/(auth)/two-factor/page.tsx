import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { TwoFactorForm } from "@/components/auth/two-factor-form";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("auth.twoFactor");
  return { title: t("title") };
}

export default async function TwoFactorPage({ searchParams }: PageProps<"/two-factor">) {
  const params = await searchParams;

  return <TwoFactorForm next={typeof params.next === "string" ? params.next : undefined} />;
}
