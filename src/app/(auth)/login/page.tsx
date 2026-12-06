import Link from "next/link";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { AlternativeSignIn } from "@/components/auth/alternative-sign-in";
import { AuthCard } from "@/components/auth/auth-card";
import { FormError } from "@/components/form/field";
import { LoginForm } from "@/components/auth/login-form";
import { enabledProviders } from "@/lib/auth-providers";
import { APP_NAME } from "@/lib/config";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("auth.login");
  return { title: t("title") };
}

const OAUTH_ERRORS = ["interrupted", "cancelled", "unverified_email", "already_linked", "failed"] as const;
type OAuthError = (typeof OAUTH_ERRORS)[number];

function isOAuthError(value: unknown): value is OAuthError {
  return OAUTH_ERRORS.includes(value as OAuthError);
}

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const t = await getTranslations("auth.login");
  const ta = await getTranslations("auth");
  const params = await searchParams;
  const next = typeof params.next === "string" ? params.next : undefined;
  const registerHref = next ? `/register?next=${encodeURIComponent(next)}` : "/register";
  const providers = await enabledProviders();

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
      <div className="grid gap-6">
        {/* A failed Google/GitHub round trip is about the buttons, so it sits above them. */}
        <FormError message={isOAuthError(params.oauth_error) ? ta(`oauthErrors.${params.oauth_error}`) : null} />
        <AlternativeSignIn providers={providers} next={next} />
        <LoginForm next={next} expired={params.expired === "1"} />
      </div>
    </AuthCard>
  );
}
