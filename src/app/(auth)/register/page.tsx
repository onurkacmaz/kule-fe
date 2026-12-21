import Link from "next/link";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { AlternativeSignIn } from "@/components/auth/alternative-sign-in";
import { AuthCard } from "@/components/auth/auth-card";
import { RegisterForm } from "@/components/auth/register-form";
import { enabledProviders } from "@/lib/auth-providers";
import { isSelfHosted } from "@/lib/self-hosted";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("auth.register");
  return { title: t("title") };
}

export default async function RegisterPage({ searchParams }: PageProps<"/register">) {
  const t = await getTranslations("auth.register");
  const params = await searchParams;
  const next = typeof params.next === "string" ? params.next : undefined;
  const providers = await enabledProviders();

  return (
    <AuthCard
      title={t("title")}
      description={t("description")}
      footer={
        <>
          {t("haveAccount")}{" "}
          <Link
            href={next ? `/login?next=${encodeURIComponent(next)}` : "/login"}
            className="font-medium text-foreground underline-offset-4 hover:underline"
          >
            {t("signIn")}
          </Link>
        </>
      }
    >
      <div className="grid gap-6">
        {/* Sign-up offers Google and GitHub only: a passkey belongs to an account that exists. */}
        <AlternativeSignIn providers={providers} next={next} passkey={false} />
        <RegisterForm next={next} agreement={!isSelfHosted()} />
      </div>
    </AuthCard>
  );
}
