import { ActivityIcon, CreditCardIcon, UsersIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";

import { CreateOrganizationForm } from "@/components/organizations/create-organization-form";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("organizations.new");
  return { title: t("title") };
}

export default async function NewOrganizationPage() {
  const t = await getTranslations("organizations.new");
  const tc = await getTranslations("common.actions");

  const separate = [
    { icon: ActivityIcon, title: t("monitorsTitle"), description: t("monitorsDescription") },
    { icon: UsersIcon, title: t("membersTitle"), description: t("membersDescription") },
    { icon: CreditCardIcon, title: t("planTitle"), description: t("planDescription") },
  ];

  return (
    <div className="max-w-4xl">
      <PageHeader back={{ href: "/dashboard", label: t("back") }} title={t("title")} description={t("description")} />
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_17rem]">
        <CreateOrganizationForm
          framed
          footerNote={t("footerNote")}
          actions={
            <Button variant="outline" asChild>
              <Link href="/dashboard">{tc("cancel")}</Link>
            </Button>
          }
        />
        <aside className="grid gap-5 rounded-xl border border-dashed p-5">
          <h2 className="text-sm font-medium">{t("asideTitle")}</h2>
          <ul className="grid gap-4">
            {separate.map(({ icon: Icon, title, description }) => (
              <li key={title} className="grid grid-cols-[2rem_1fr] gap-3">
                <span className="flex size-8 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                  <Icon className="size-4" aria-hidden="true" />
                </span>
                <div className="grid gap-0.5">
                  <p className="text-sm font-medium">{title}</p>
                  <p className="text-sm text-pretty text-muted-foreground">{description}</p>
                </div>
              </li>
            ))}
          </ul>
          <p className="border-t pt-4 text-xs text-pretty text-muted-foreground">{t("switchHint")}</p>
        </aside>
      </div>
    </div>
  );
}
