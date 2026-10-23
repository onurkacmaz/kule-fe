import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { getFormatter, getTranslations } from "next-intl/server";

import { AuthCard } from "@/components/auth/auth-card";
import { InvitationActions } from "@/components/auth/invitation-actions";
import { Button } from "@/components/ui/button";
import { APP_NAME, SESSION_COOKIE } from "@/lib/config";
import { ApiError } from "@/lib/api/errors";
import { backend } from "@/lib/api/server";
import type { Envelope, Invitation, User } from "@/lib/api/types";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("auth.invitation");
  return { title: t("titleGeneric") };
}

export default async function AcceptInvitationPage({ params }: PageProps<"/invitations/[token]/accept">) {
  const { token } = await params;
  const t = await getTranslations("auth.invitation");
  const tc = await getTranslations("common");
  const format = await getFormatter();
  const here = `/invitations/${encodeURIComponent(token)}/accept`;

  if (!(await cookies()).has(SESSION_COOKIE)) {
    return (
      <AuthCard title={t("titleGeneric")} description={t("descriptionGeneric")}>
        <div className="grid gap-2">
          <Button asChild className="w-full">
            <Link href={`/login?next=${encodeURIComponent(here)}`}>{t("signIn")}</Link>
          </Button>
          <Button asChild variant="outline" className="w-full">
            <Link href={`/register?next=${encodeURIComponent(here)}`}>{t("createAccount")}</Link>
          </Button>
        </div>
      </AuthCard>
    );
  }

  let invitation: Invitation;
  let user: User;

  try {
    [invitation, user] = await Promise.all([
      backend<Envelope<Invitation>>(`/invitations/token/${encodeURIComponent(token)}`, { organizationId: null }).then(
        (result) => result.data,
      ),
      backend<Envelope<User>>("/user", { organizationId: null }).then((result) => result.data),
    ]);
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      return (
        <AuthCard title={t("titleGeneric")} description={t("descriptionGeneric")}>
          <Button asChild className="w-full">
            <Link href={`/api/auth/logout?next=${encodeURIComponent(here)}`}>{t("signIn")}</Link>
          </Button>
        </AuthCard>
      );
    }

    return (
      <AuthCard title={t("titleGeneric")} description={t("unavailable")}>
        <Button asChild variant="outline" className="w-full">
          <Link href="/dashboard">{tc("notFound.home")}</Link>
        </Button>
      </AuthCard>
    );
  }

  const organization = invitation.organization?.name ?? "";

  if (!invitation.can_be_accepted) {
    return <AuthCard title={t("titleGeneric")} description={invitation.is_expired ? t("expired") : t("unavailable")} />;
  }

  if (invitation.email.toLowerCase() !== user.email.toLowerCase()) {
    return (
      <AuthCard title={t("title", { organization })} description={t("wrongAccount", { email: invitation.email })}>
        <Button asChild variant="outline" className="w-full">
          <Link href={`/api/auth/logout?next=${encodeURIComponent(here)}`}>{t("signIn")}</Link>
        </Button>
      </AuthCard>
    );
  }

  return (
    <AuthCard title={t("title", { organization })} description={t("description", { organization, app: APP_NAME })}>
      <div className="grid gap-4">
        {invitation.expires_at ? (
          <p className="text-sm text-muted-foreground">
            {t("expires", { date: format.dateTime(new Date(invitation.expires_at), { dateStyle: "long" }) })}
          </p>
        ) : null}
        <InvitationActions token={token} organizationId={invitation.organization_id} organization={organization} />
      </div>
    </AuthCard>
  );
}
