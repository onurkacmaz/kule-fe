"use client";

import { useMutation } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { api } from "@/lib/api/client";
import { switchOrganization } from "@/lib/session-client";

export function InvitationActions({
  token,
  organizationId,
  organization,
}: {
  token: string;
  organizationId: string;
  organization: string;
}) {
  const t = useTranslations("auth.invitation");
  const tc = useTranslations("common");
  const router = useRouter();
  const path = `/invitations/token/${encodeURIComponent(token)}`;

  const accept = useMutation({
    mutationFn: async () => {
      await api(`${path}/accept`, { method: "POST", organizationId: null });
      await switchOrganization(organizationId);
    },
    onSuccess: () => {
      toast.success(t("accepted", { organization }));
      router.replace("/dashboard");
      router.refresh();
    },
    onError: () => toast.error(tc("errors.generic")),
  });

  const decline = useMutation({
    mutationFn: () => api(`${path}/reject`, { method: "POST", organizationId: null }),
    onSuccess: () => {
      toast.success(t("declined"));
      router.replace("/dashboard");
    },
    onError: () => toast.error(tc("errors.generic")),
  });

  const busy = accept.isPending || decline.isPending;

  return (
    <div className="grid gap-2">
      <Button className="w-full" disabled={busy} onClick={() => accept.mutate()}>
        {accept.isPending ? t("accepting") : t("accept")}
      </Button>
      <Button variant="ghost" className="w-full" disabled={busy} onClick={() => decline.mutate()}>
        {t("decline")}
      </Button>
    </div>
  );
}
