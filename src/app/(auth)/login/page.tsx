import Link from "next/link";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { AuthCard } from "@/components/auth/auth-card";
import { LoginForm } from "@/components/auth/login-form";
import { APP_NAME } from "@/lib/config";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("auth.login");
  return { title: t("title") };
}

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const t = await getTranslations("auth.login");
  const params = await searchParams;
  const next = typeof params.next === "string" ? params.next : undefined;
  const registerHref = next ? `/register?next=${encodeURIComponent(next)}` : "/register";

  return (
    <AuthCard
      title={t("title")}
      description={t("description")}
      footer={
        <>
          {t("noAccount", { app: APP_NAME })}{" "}
          <Link href={registerHref} className="font-medium text-foreground underline-offset-4 hover:underline">
            {t("createAccount")}
          </Link>
        </>
      }
    >
      <LoginForm next={next} expired={params.expired === "1"} />
    </AuthCard>
  );
}
