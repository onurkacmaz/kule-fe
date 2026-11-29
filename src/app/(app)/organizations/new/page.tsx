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
    <>
      <PageHeader back={{ href: "/dashboard", label: t("back") }} title={t("title")} description={t("description")} />
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <CreateOrganizationForm
          framed
          footerNote={t("footerNote")}
          actions={
            <Button variant="ghost" className="text-muted-foreground hover:text-foreground" asChild>
              <Link href="/dashboard">{tc("cancel")}</Link>
            </Button>
          }
        />
        {/* What a new organization keeps to itself, as a list of rows on one frame: bare marks, no tiles. */}
        <aside className="grid gap-3">
          <h2 className="text-sm font-medium">{t("asideTitle")}</h2>
          <ul className="divide-y rounded-lg border">
            {separate.map(({ icon: Icon, title, description }) => (
              <li key={title} className="grid grid-cols-[1rem_1fr] gap-3 px-4 py-3.5">
                <Icon className="mt-0.5 size-4 text-muted-foreground" aria-hidden="true" />
                <div className="grid gap-0.5">
                  <p className="text-sm font-medium">{title}</p>
                  <p className="text-sm text-pretty text-muted-foreground">{description}</p>
                </div>
              </li>
            ))}
          </ul>
          <p className="text-xs text-pretty text-muted-foreground">{t("switchHint")}</p>
        </aside>
      </div>
    </>
  );
}
