"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";

import { useSession } from "@/components/app/session-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/lib/api/client";
import type { Envelope, Incident } from "@/lib/api/types";
import { keys } from "@/lib/queries";
import { toastError } from "@/lib/toast-error";

/** The root cause and what was done about it, published on status pages once the incident is resolved. */
export function PostmortemCard({ incident, canManage }: { incident: Incident; canManage: boolean }) {
  const t = useTranslations("incidents.postmortem");
  const tc = useTranslations("common");
  const queryClient = useQueryClient();
  const { organization } = useSession();
  const [text, setText] = useState(incident.postmortem ?? "");
  const [published, setPublished] = useState(Boolean(incident.postmortem_published_at));
  const resolved = incident.status === "resolved";

  const save = useMutation({
    mutationFn: () =>
      api<Envelope<Incident>>(`/incidents/${incident.id}/postmortem`, {
        method: "PUT",
        body: { postmortem: text.trim() === "" ? null : text, published: published && resolved },
      }),
    onSuccess: (result) => {
      queryClient.setQueryData(keys.incident(organization.id, incident.id), result.data);
      toast.success(result.data.postmortem_published_at ? t("published") : t("saved"));
    },
    onError: (error) => toastError(error, tc),
  });

  if (!canManage && !incident.postmortem) return null;

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("title")}</CardTitle>
        <CardDescription>{t("description")}</CardDescription>
        {incident.postmortem_published_at ? (
          <CardAction>
            <Badge variant="outline">{t("publicBadge")}</Badge>
          </CardAction>
        ) : null}
      </CardHeader>
      <CardContent className="grid gap-4">
        {canManage ? (
          <>
            <Textarea
              rows={8}
              value={text}
              onChange={(event) => setText(event.target.value)}
              placeholder={t("placeholder")}
              aria-label={t("title")}
            />
            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="flex items-center gap-2 text-sm">
                <Switch checked={published && resolved} disabled={!resolved} onCheckedChange={setPublished} />
                {resolved ? t("publish") : t("publishAfterResolved")}
              </label>
              <Button size="sm" disabled={save.isPending} onClick={() => save.mutate()}>
                {tc("actions.save")}
              </Button>
            </div>
          </>
        ) : (
          <p className="text-sm whitespace-pre-line">{incident.postmortem}</p>
        )}
      </CardContent>
    </Card>
  );
}
