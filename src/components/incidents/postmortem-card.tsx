"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";

import { useSession } from "@/components/app/session-provider";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/lib/api/client";
import { ApiError } from "@/lib/api/errors";
import type { Envelope, Incident } from "@/lib/api/types";
import { keys, useMonitoringUsage } from "@/lib/queries";
import { toastError } from "@/lib/toast-error";

/** The root cause and what was done about it, published on status pages once the incident is resolved. */
export function PostmortemCard({
  incident,
  canManage,
  aiAvailable,
}: {
  incident: Incident;
  canManage: boolean;
  aiAvailable?: boolean;
}) {
  const t = useTranslations("incidents.postmortem");
  const tc = useTranslations("common");
  const queryClient = useQueryClient();
  const { organization } = useSession();
  const usage = useMonitoringUsage();
  const available = aiAvailable ?? usage.data?.ai_available ?? false;
  const [text, setText] = useState(incident.postmortem ?? "");
  const [published, setPublished] = useState(Boolean(incident.postmortem_published_at));
  const [draftNote, setDraftNote] = useState(false);
  const [overwriting, setOverwriting] = useState(false);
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

  const draft = useMutation({
    mutationFn: () =>
      api<Envelope<{ summary: string; postmortem: string }>>(`/incidents/${incident.id}/postmortem/draft`, {
        method: "POST",
      }),
    onSuccess: (result) => {
      setText(`${result.data.summary}\n\n${result.data.postmortem}`);
      setDraftNote(true);
    },
    onError: (error) => {
      if (error instanceof ApiError) {
        if (error.status === 429) {
          toast.error(t("rateLimited"));
          return;
        }
        if (error.status === 502) {
          toast.error(t("draftFailed"));
          return;
        }
      }
      toastError(error, tc);
    },
  });

  function handleDraft() {
    if (text.trim() !== "") {
      setOverwriting(true);
      return;
    }
    draft.mutate();
  }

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
              onChange={(event) => {
                setText(event.target.value);
                setDraftNote(false);
              }}
              placeholder={t("placeholder")}
              aria-label={t("title")}
            />
            {draftNote ? <p className="text-sm text-muted-foreground">{t("draftNote")}</p> : null}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="flex items-center gap-2 text-sm">
                <Switch checked={published && resolved} disabled={!resolved} onCheckedChange={setPublished} />
                {resolved ? t("publish") : t("publishAfterResolved")}
              </label>
              <div className="flex items-center gap-2">
                {available ? (
                  <Button size="sm" variant="outline" disabled={draft.isPending} onClick={handleDraft}>
                    {draft.isPending ? t("drafting") : t("draftWithAi")}
                  </Button>
                ) : null}
                <Button size="sm" disabled={save.isPending} onClick={() => save.mutate()}>
                  {tc("actions.save")}
                </Button>
              </div>
            </div>
          </>
        ) : (
          <p className="text-sm whitespace-pre-line">{incident.postmortem}</p>
        )}
      </CardContent>
      <ConfirmDialog
        open={overwriting}
        onOpenChange={setOverwriting}
        title={t("overwriteTitle")}
        description={t("overwriteConfirm")}
        confirmLabel={t("draftWithAi")}
        confirmVariant="default"
        onConfirm={async () => {
          await draft.mutateAsync();
        }}
      />
    </Card>
  );
}
