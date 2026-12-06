"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CalendarClockIcon, DownloadIcon } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/confirm-dialog";
import { Field } from "@/components/form/field";
import { PasswordInput } from "@/components/form/password-input";
import { SettingsCard } from "@/components/settings/settings-card";
import { SIGN_IN_METHODS_KEY } from "@/components/settings/sign-in-methods";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { missingPassword, useConfirmedMutation } from "@/hooks/use-confirmed-mutation";
import { api } from "@/lib/api/client";
import { ApiError } from "@/lib/api/errors";
import type { Envelope, SignInMethods } from "@/lib/api/types";
import { keys } from "@/lib/queries";
import { logout } from "@/lib/session-client";
import { toastError } from "@/lib/toast-error";

interface DataExport {
  personal_information: { deletion_requested_at: string | null };
}

/** When the account was scheduled for deletion; the export is the only place the API reports it. */
function useDeletionRequest() {
  return useQuery({
    queryKey: [...keys.user, "deletion"],
    queryFn: ({ signal }) =>
      api<Envelope<DataExport>>("/gdpr/export", { signal, organizationId: null }).then(
        (result) => result.data.personal_information.deletion_requested_at,
      ),
    staleTime: Infinity,
  });
}

export function PrivacySettings() {
  return (
    <div className="grid gap-6">
      <ExportCard />
      <DeletionCard />
    </div>
  );
}

function ExportCard() {
  const t = useTranslations("privacy.export");

  return (
    <SettingsCard
      title={t("title")}
      description={t("description")}
      footerNote={t("note")}
      footer={
        <Button size="sm" variant="outline" asChild>
          {/* The API answers with a JSON file to save; a plain link lets the browser download it. */}
          <a href="/api/backend/gdpr/download" download>
            <DownloadIcon />
            {t("action")}
          </a>
        </Button>
      }
    >
      <ul className="grid gap-1.5 text-sm text-muted-foreground sm:grid-cols-2">
        {(["profile", "organizations", "subscriptions", "monitoring", "activity", "tokens"] as const).map((item) => (
          <li key={item} className="flex items-center gap-2">
            <span className="size-1 rounded-full bg-muted-foreground/60" aria-hidden="true" />
            {t(`includes.${item}`)}
          </li>
        ))}
      </ul>
    </SettingsCard>
  );
}

function DeletionCard() {
  const t = useTranslations("privacy.delete");
  const tc = useTranslations("common");
  const format = useFormatter();
  const queryClient = useQueryClient();
  const request = useDeletionRequest();
  const [confirmSchedule, setConfirmSchedule] = useState(false);
  const [deleteNow, setDeleteNow] = useState(false);
  const [scheduledFor, setScheduledFor] = useState<string | null>(null);

  const cancel = useMutation({
    mutationFn: () => api("/gdpr/cancel-deletion", { method: "POST", organizationId: null }),
    onSuccess: () => {
      queryClient.setQueryData([...keys.user, "deletion"], null);
      setScheduledFor(null);
      toast.success(t("canceled"));
    },
    onError: (error) => toastError(error, tc),
  });

  const requested = request.data ?? null;
  const date = scheduledFor
    ? format.dateTime(new Date(`${scheduledFor}T12:00:00`), { dateStyle: "long" })
    : requested
      ? format.dateTime(new Date(requested), { dateStyle: "long" })
      : null;

  return (
    <>
      <SettingsCard
        tone="destructive"
        title={t("title")}
        description={t("description")}
        footer={
          request.isPending ? undefined : requested ? (
            <Button size="sm" variant="outline" disabled={cancel.isPending} onClick={() => cancel.mutate()}>
              {t("cancel")}
            </Button>
          ) : (
            <>
              <Button size="sm" variant="outline" onClick={() => setConfirmSchedule(true)}>
                {t("schedule")}
              </Button>
              <Button size="sm" variant="destructive" onClick={() => setDeleteNow(true)}>
                {t("now")}
              </Button>
            </>
          )
        }
      >
        {request.isPending ? (
          <Skeleton className="h-16" />
        ) : requested ? (
          <Alert variant="destructive">
            <CalendarClockIcon />
            <AlertTitle>{scheduledFor ? t("scheduledTitle", { date: date ?? "" }) : t("requestedTitle")}</AlertTitle>
            <AlertDescription>
              {scheduledFor ? t("scheduledHelp") : t("requestedHelp", { date: date ?? "" })}
            </AlertDescription>
          </Alert>
        ) : (
          <ul className="grid gap-2 text-sm text-muted-foreground">
            <li>{t("effects.organizations")}</li>
            <li>{t("effects.memberships")}</li>
            <li>{t("effects.signOut")}</li>
          </ul>
        )}
      </SettingsCard>

      <ConfirmDialog
        open={confirmSchedule}
        onOpenChange={setConfirmSchedule}
        title={t("scheduleTitle")}
        description={t("scheduleDescription")}
        confirmLabel={t("schedule")}
        onConfirm={async () => {
          try {
            const result = await api<Envelope<{ deletion_date: string }>>("/gdpr/request-deletion", {
              method: "POST",
              organizationId: null,
            });
            setScheduledFor(result.data.deletion_date);
            queryClient.setQueryData([...keys.user, "deletion"], new Date().toISOString());
          } catch (error) {
            toastError(error, tc);
            throw error;
          }
        }}
      />

      <DeleteNowDialog open={deleteNow} onOpenChange={setDeleteNow} />
    </>
  );
}

function DeleteNowDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const t = useTranslations("privacy.delete.nowDialog");
  const tc = useTranslations("common");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const methods = useQuery({
    queryKey: SIGN_IN_METHODS_KEY,
    queryFn: () => api<Envelope<SignInMethods>>("/auth/sign-in-methods", { organizationId: null }).then((r) => r.data),
    enabled: open,
  });
  // A password-less account confirms its identity instead of typing a password.
  const hasPassword = methods.data?.has_password ?? true;

  const remove = useConfirmedMutation({
    confirmWhen: hasPassword ? undefined : missingPassword("password"),
    mutationFn: () =>
      api("/gdpr/delete", { method: "DELETE", body: hasPassword ? { password } : {}, organizationId: null }),
    onSuccess: async () => {
      await logout();
      // A full load leaves nothing of the deleted account on screen.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- see above
      window.location.assign("/login");
    },
    onError: (failure) => {
      if (failure instanceof ApiError && failure.status === 422) return setError(t("wrong"));
      toastError(failure, tc);
    },
  });

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        onOpenChange(next);
        if (!next) {
          setPassword("");
          setError(null);
        }
      }}
    >
      <DialogContent closeLabel={tc("actions.close")}>
        <form
          className="grid gap-5"
          onSubmit={(event) => {
            event.preventDefault();
            if (hasPassword && !password) return setError(t("required"));
            setError(null);
            remove.mutate();
          }}
        >
          <DialogHeader>
            <DialogTitle>{t("title")}</DialogTitle>
            <DialogDescription>{hasPassword ? t("description") : t("descriptionNoPassword")}</DialogDescription>
          </DialogHeader>
          {hasPassword ? (
            <Field label={t("password")} error={error ?? undefined}>
              <PasswordInput
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoFocus
              />
            </Field>
          ) : null}
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
              {tc("actions.cancel")}
            </Button>
            <Button type="submit" variant="destructive" disabled={remove.isPending}>
              {t("submit")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
