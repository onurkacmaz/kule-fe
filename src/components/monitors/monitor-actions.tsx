"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { EllipsisIcon, PauseIcon, PencilIcon, PlayIcon, Trash2Icon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";

import { useSession } from "@/components/app/session-provider";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { api } from "@/lib/api/client";
import type { Envelope, Monitor } from "@/lib/api/types";
import { keys } from "@/lib/queries";
import { toastError } from "@/lib/toast-error";

export function MonitorActions({ monitor }: { monitor: Monitor }) {
  const t = useTranslations("monitors.actions");
  const tc = useTranslations("common");
  const { organization } = useSession();
  const queryClient = useQueryClient();
  const router = useRouter();
  const [confirmDelete, setConfirmDelete] = useState(false);

  const toggle = useMutation({
    mutationFn: () =>
      api<Envelope<Monitor>>(`/monitors/${monitor.id}/${monitor.is_paused ? "resume" : "pause"}`, { method: "POST" }),
    onSuccess: () => {
      toast.success(monitor.is_paused ? t("resumed") : t("paused"));
      return queryClient.invalidateQueries({ queryKey: keys.monitors(organization.id) });
    },
    onError: (error) => toastError(error, tc),
  });

  const remove = useMutation({
    mutationFn: () => api(`/monitors/${monitor.id}`, { method: "DELETE" }),
    onSuccess: async () => {
      toast.success(t("deleted"));
      router.replace("/monitors");
      await queryClient.invalidateQueries({ queryKey: keys.all(organization.id) });
    },
    onError: (error) => toastError(error, tc),
  });

  return (
    <>
      <Button variant="outline" disabled={toggle.isPending} onClick={() => toggle.mutate()}>
        {monitor.is_paused ? <PlayIcon /> : <PauseIcon />}
        {monitor.is_paused ? t("resume") : t("pause")}
      </Button>
      <Button variant="outline" asChild>
        <Link href={`/monitors/${monitor.id}/edit`}>
          <PencilIcon />
          {t("edit")}
        </Link>
      </Button>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="icon" aria-label={tc("actions.more")}>
            <EllipsisIcon />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem variant="destructive" onSelect={() => setConfirmDelete(true)}>
            <Trash2Icon />
            {t("delete")}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title={t("deleteTitle", { name: monitor.name })}
        description={t("deleteDescription")}
        confirmLabel={t("delete")}
        onConfirm={() => remove.mutateAsync()}
      />
    </>
  );
}
