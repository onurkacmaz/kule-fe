"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CheckCheckIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";

import { useSession } from "@/components/app/session-provider";
import { Field } from "@/components/form/field";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/lib/api/client";
import type { Envelope, Incident } from "@/lib/api/types";
import { keys } from "@/lib/queries";
import { toastError } from "@/lib/toast-error";

export function AcknowledgeDialog({ incident }: { incident: Incident }) {
  const t = useTranslations("incidents.acknowledge");
  const tc = useTranslations("common");
  const { organization } = useSession();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState("");

  const acknowledge = useMutation({
    mutationFn: () =>
      api<Envelope<Incident>>(`/incidents/${incident.id}/acknowledge`, {
        method: "POST",
        body: { note: note.trim() === "" ? null : note.trim() },
      }),
    onSuccess: async () => {
      toast.success(t("done"));
      setOpen(false);
      await queryClient.invalidateQueries({ queryKey: keys.incidents(organization.id) });
    },
    onError: (error) => toastError(error, tc),
  });

  return (
    <Dialog open={open} onOpenChange={(next) => !acknowledge.isPending && setOpen(next)}>
      <DialogTrigger asChild>
        <Button>
          <CheckCheckIcon />
          {t("action")}
        </Button>
      </DialogTrigger>
      <DialogContent closeLabel={tc("actions.close")}>
        <form
          className="grid gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            acknowledge.mutate();
          }}
        >
          <DialogHeader>
            <DialogTitle>{t("title")}</DialogTitle>
            <DialogDescription>{t("description")}</DialogDescription>
          </DialogHeader>
          <Field label={t("note")} description={t("noteHelp")}>
            <Textarea
              value={note}
              onChange={(event) => setNote(event.target.value)}
              maxLength={1000}
              rows={3}
              placeholder={t("notePlaceholder")}
            />
          </Field>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)} disabled={acknowledge.isPending}>
              {tc("actions.cancel")}
            </Button>
            <Button type="submit" disabled={acknowledge.isPending}>
              {acknowledge.isPending ? t("submitting") : t("submit")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
