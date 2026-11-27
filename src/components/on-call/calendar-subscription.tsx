"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";

import { CopyField } from "@/components/copy-button";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api/client";
import { toastError } from "@/lib/toast-error";

/** Generates and rotates the secret URL a calendar app uses to follow a schedule. */
export function CalendarSubscription({ scheduleId }: { scheduleId: string }) {
  const t = useTranslations("onCall.calendar");
  const tc = useTranslations("common");
  const [created, setCreated] = useState<string | null>(null);
  const [resetting, setResetting] = useState(false);
  // Opening the page must never rotate the link: only read the one already handed out.
  const existing = useQuery({
    queryKey: ["on-call-schedules", scheduleId, "ical-link"],
    queryFn: () => api<{ data: { url: string | null } }>(`/on-call-schedules/${scheduleId}/ical-token`),
  });
  const url = created ?? existing.data?.data.url ?? null;
  const token = useMutation({
    mutationFn: () => api<{ data: { url: string } }>(`/on-call-schedules/${scheduleId}/ical-token`, { method: "POST" }),
    onSuccess: (response) => {
      setCreated(response.data.url);
      toast.success(t("created"));
    },
    onError: (error) => toastError(error, tc),
  });

  return (
    <>
      {url ? (
        <div className="grid gap-1.5">
          <div className="flex flex-wrap items-center gap-3">
            <Button type="button" variant="outline" size="sm" onClick={() => setResetting(true)}>
              {t("reset")}
            </Button>
            <a
              href={url.replace(/^https?:/, "webcal:")}
              className="text-sm text-primary underline-offset-4 hover:underline"
            >
              {t("open")}
            </a>
          </div>
          <p className="text-xs text-muted-foreground">{t("help")}</p>
          <CopyField value={url} label={t("copy")} />
        </div>
      ) : (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => token.mutate()}
          disabled={token.isPending || existing.isPending}
        >
          {t("subscribe")}
        </Button>
      )}
      <ConfirmDialog
        open={resetting}
        onOpenChange={setResetting}
        title={t("resetTitle")}
        description={t("resetDescription")}
        confirmLabel={t("resetConfirm")}
        confirmVariant="default"
        onConfirm={async () => {
          await token.mutateAsync();
        }}
      />
    </>
  );
}
