import type { Metadata } from "next";
import { cookies } from "next/headers";
import { getTranslations } from "next-intl/server";

import { LinkAccountForm } from "@/components/auth/link-account-form";
import type { ConfirmMethod } from "@/lib/api/types";
import { LINK_COOKIE } from "@/lib/config";

const METHODS: ConfirmMethod[] = ["password", "passkey", "totp", "email_code"];

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("auth.linkAccount");
  return { title: t("pageTitle") };
}

/**
 * Reached from a Google/GitHub callback when an account already has that
 * e-mail address. The ticket itself stays in its httpOnly cookie; the query
 * only carries what the page shows.
 */
export default async function LinkAccountPage({ searchParams }: PageProps<"/link-account">) {
  const params = await searchParams;
  const store = await cookies();
  const text = (value: string | string[] | undefined) => (typeof value === "string" ? value : "");
  const methods = text(params.methods)
    .split(",")
    .filter((method): method is ConfirmMethod => METHODS.includes(method as ConfirmMethod));

  return (
    <LinkAccountForm
      provider={text(params.provider)}
      email={text(params.email)}
      methods={methods}
      next={text(params.next) || undefined}
      expired={!store.has(LINK_COOKIE)}
    />
  );
}
