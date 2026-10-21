import { CircleAlertIcon, CircleCheckIcon } from "lucide-react";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { getTranslations } from "next-intl/server";

import { AuthCard } from "@/components/auth/auth-card";
import { ResendVerificationButton } from "@/components/auth/resend-verification-button";
import { Button } from "@/components/ui/button";
import { SESSION_COOKIE } from "@/lib/config";
import { backendUrl } from "@/lib/api/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("auth.verifyEmail");
  return { title: t("title") };
}

/**
 * Opens the signed verification link from the e-mail. Only the path and query
 * of `verify_url` are used, so the page cannot be made to fetch another host.
 */
async function verify(verifyUrl: string | undefined): Promise<boolean> {
  if (!verifyUrl) {
    return false;
  }

  let url: URL;

  try {
    url = new URL(verifyUrl);
  } catch {
    return false;
  }

  if (!url.pathname.startsWith("/api/v1/auth/email/verify/")) {
    return false;
  }

  try {
    const response = await fetch(`${backendUrl()}${url.pathname}${url.search}`, {
      headers: { Accept: "application/json" },
      cache: "no-store",
    });
    return response.ok;
  } catch {
    return false;
  }
}

export default async function VerifyEmailPage({ searchParams }: PageProps<"/verify-email">) {
  const t = await getTranslations("auth.verifyEmail");
  const params = await searchParams;
  const verified = await verify(typeof params.verify_url === "string" ? params.verify_url : undefined);
  const signedIn = (await cookies()).has(SESSION_COOKIE);

  return (
    <AuthCard title={t("title")}>
      <div className="grid gap-5">
        <div className="flex gap-3 text-sm leading-relaxed text-muted-foreground">
          {verified ? (
            <CircleCheckIcon className="mt-0.5 size-5 shrink-0 text-up" aria-hidden="true" />
          ) : (
            <CircleAlertIcon className="mt-0.5 size-5 shrink-0 text-destructive" aria-hidden="true" />
          )}
          <p>{verified ? t("success") : t("failed")}</p>
        </div>
        {verified || !signedIn ? (
          <Button asChild className="w-full">
            <Link href={signedIn ? "/dashboard" : "/login"}>{t("continue")}</Link>
          </Button>
        ) : (
          <ResendVerificationButton />
        )}
      </div>
    </AuthCard>
  );
}
