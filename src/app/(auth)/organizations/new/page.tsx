import { ActivityIcon, CreditCardIcon, UsersIcon } from "lucide-react";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { AuthCard } from "@/components/auth/auth-card";
import { CreateOrganizationForm } from "@/components/organizations/create-organization-form";
import { getSession } from "@/lib/session";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("organizations.new");
  return { title: t("title") };
}

/**
 * A new organization, on the same split sheet as sign-in and the first
 * organization: one decision, so it gets the screen to itself rather than a
 * page inside the app. The header's back link returns to the dashboard.
 */
export default async function NewOrganizationPage() {
  // Outside the app layout, so the session is checked here: an expired token goes back to sign in.
  await getSession("/organizations/new");
  const t = await getTranslations("organizations.new");

  const separate = [
    { icon: ActivityIcon, title: t("monitorsTitle"), description: t("monitorsDescription") },
    { icon: UsersIcon, title: t("membersTitle"), description: t("membersDescription") },
    { icon: CreditCardIcon, title: t("planTitle"), description: t("planDescription") },
  ];

  return (
    <AuthCard
      title={t("title")}
      description={`${t("description")} ${t("footerNote")}`}
      footer={
        <div className="grid gap-4">
          <p className="font-medium text-foreground">{t("asideTitle")}</p>
          <ul className="grid gap-3.5">
            {separate.map(({ icon: Icon, title, description }) => (
              <li key={title} className="grid grid-cols-[1rem_1fr] gap-3">
                <Icon className="mt-0.5 size-4" aria-hidden="true" />
                <div className="grid gap-0.5">
                  <p className="text-foreground">{title}</p>
                  <p className="text-pretty">{description}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      }
    >
      <CreateOrganizationForm />
    </AuthCard>
  );
}
