import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { AuthCard } from "@/components/auth/auth-card";
import { CreateOrganizationForm } from "@/components/organizations/create-organization-form";
import { SignOutButton } from "@/components/organizations/sign-out-button";
import { ApiError } from "@/lib/api/errors";
import { backend } from "@/lib/api/server";
import type { Envelope, Paginated, Organization, User } from "@/lib/api/types";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("organizations.onboarding");
  return { title: t("pageTitle") };
}

export default async function OnboardingPage() {
  const t = await getTranslations("organizations.onboarding");
  let user: User;

  try {
    const [me, organizations] = await Promise.all([
      backend<Envelope<User>>("/user", { organizationId: null }),
      backend<Paginated<Organization>>("/organizations?per_page=1", { organizationId: null }),
    ]);
    user = me.data;
    if (organizations.data.length > 0) redirect("/dashboard");
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      redirect("/api/auth/logout?reason=expired&next=%2Fonboarding");
    }
    throw error;
  }

  return (
    <AuthCard
      title={t("title", { name: user.name.split(" ")[0] })}
      description={t("description")}
      footer={
        <div className="grid gap-1">
          <p>{t("invited")}</p>
          <p>
            {t("signedInAs", { email: user.email })} <SignOutButton />
          </p>
        </div>
      }
    >
      <CreateOrganizationForm />
    </AuthCard>
  );
}
