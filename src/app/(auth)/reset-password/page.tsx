import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { ResetPasswordForm } from "@/components/auth/reset-password-form";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("auth.resetPassword");
  return { title: t("title") };
}

export default async function ResetPasswordPage({ searchParams }: PageProps<"/reset-password">) {
  const params = await searchParams;

  return (
    <ResetPasswordForm
      token={typeof params.token === "string" ? params.token : ""}
      email={typeof params.email === "string" ? params.email : ""}
    />
  );
}
