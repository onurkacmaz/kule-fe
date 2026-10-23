"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { PencilIcon } from "lucide-react";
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
import { Input } from "@/components/ui/input";
import { api } from "@/lib/api/client";
import type { Envelope, Incident } from "@/lib/api/types";
import { keys } from "@/lib/queries";
import { toastError } from "@/lib/toast-error";

export function RenameIncidentDialog({ incident }: { incident: Incident }) {
  const t = useTranslations("incidents.rename");
  const tc = useTranslations("common");
  const { organization } = useSession();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState(incident.title ?? "");

  const rename = useMutation({
    mutationFn: () =>
      api<Envelope<Incident>>(`/incidents/${incident.id}`, {
        method: "PUT",
        body: { title: title.trim() === "" ? null : title.trim() },
      }),
    onSuccess: async () => {
      toast.success(t("done"));
      setOpen(false);
      await queryClient.invalidateQueries({ queryKey: keys.incidents(organization.id) });
    },
    onError: (error) => toastError(error, tc),
  });

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (rename.isPending) return;
        // Start from the current title every time the dialog opens.
        if (next) setTitle(incident.title ?? "");
        setOpen(next);
      }}
    >
      <DialogTrigger asChild>
        <Button variant="outline">
          <PencilIcon />
          {t("action")}
        </Button>
      </DialogTrigger>
      <DialogContent closeLabel={tc("actions.close")}>
        <form
          className="grid gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            rename.mutate();
          }}
        >
          <DialogHeader>
            <DialogTitle>{t("title")}</DialogTitle>
            <DialogDescription>{t("description")}</DialogDescription>
          </DialogHeader>
          <Field label={t("label")} description={t("help")}>
            <Input
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              maxLength={255}
              placeholder={incident.monitor?.name ?? t("placeholder")}
              autoFocus
            />
          </Field>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)} disabled={rename.isPending}>
              {tc("actions.cancel")}
            </Button>
            <Button type="submit" disabled={rename.isPending}>
              {rename.isPending ? t("submitting") : tc("actions.save")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
