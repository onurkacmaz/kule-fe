import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";

import { CreateOrganizationForm } from "@/components/organizations/create-organization-form";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("organizations.new");
  return { title: t("title") };
}

export default async function NewOrganizationPage() {
  const t = await getTranslations("organizations.new");
  const tc = await getTranslations("common.actions");

  return (
    <div className="max-w-xl">
      <PageHeader title={t("title")} description={t("description")} />
      <Card>
        <CardContent>
          <CreateOrganizationForm
            actions={
              <Button variant="outline" asChild>
                <Link href="/dashboard">{tc("cancel")}</Link>
              </Button>
            }
          />
        </CardContent>
      </Card>
    </div>
  );
}
