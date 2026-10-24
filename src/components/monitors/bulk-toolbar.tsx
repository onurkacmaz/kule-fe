"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";

import { useSession } from "@/components/app/session-provider";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/api/client";
import { keys } from "@/lib/queries";
import { toastError } from "@/lib/toast-error";

type Action = "pause" | "resume" | "delete" | "add_tags" | "remove_tags";

/** Actions on the selected monitors. */
export function BulkToolbar({ ids, onDone }: { ids: string[]; onDone: () => void }) {
  const t = useTranslations("monitors.bulk");
  const tc = useTranslations("common");
  const queryClient = useQueryClient();
  const { organization } = useSession();
  const [tag, setTag] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);

  const run = useMutation({
    mutationFn: (action: Action) =>
      api<{ data: { updated: string[]; skipped: { id: string; reason: string }[] } }>("/monitors/bulk", {
        method: "POST",
        body: { action, monitor_ids: ids, ...(action.endsWith("_tags") ? { tags: [tag.trim()] } : {}) },
      }),
    onSuccess: async (result) => {
      await queryClient.invalidateQueries({ queryKey: keys.monitors(organization.id) });
      toast.success(t("done", { count: result.data.updated.length }));
      for (const skipped of result.data.skipped) toast.warning(skipped.reason);
      setTag("");
      onDone();
    },
    onError: (error) => toastError(error, tc),
  });

  return (
    <div className="flex flex-wrap items-center gap-2 rounded-lg border bg-muted/40 px-3 py-2">
      <span className="text-sm font-medium">{t("selected", { count: ids.length })}</span>
      <Button size="sm" variant="outline" disabled={run.isPending} onClick={() => run.mutate("pause")}>
        {t("pause")}
      </Button>
      <Button size="sm" variant="outline" disabled={run.isPending} onClick={() => run.mutate("resume")}>
        {t("resume")}
      </Button>
      <Input
        value={tag}
        onChange={(event) => setTag(event.target.value)}
        placeholder={t("tagPlaceholder")}
        aria-label={t("tagPlaceholder")}
        className="h-8 w-32"
      />
      <Button
        size="sm"
        variant="outline"
        disabled={run.isPending || tag.trim() === ""}
        onClick={() => run.mutate("add_tags")}
      >
        {t("addTag")}
      </Button>
      <Button
        size="sm"
        variant="outline"
        disabled={run.isPending || tag.trim() === ""}
        onClick={() => run.mutate("remove_tags")}
      >
        {t("removeTag")}
      </Button>
      <Button
        size="sm"
        variant="ghost"
        className="text-destructive"
        disabled={run.isPending}
        onClick={() => setConfirmDelete(true)}
      >
        {tc("actions.delete")}
      </Button>
      <Button size="sm" variant="ghost" className="ml-auto" onClick={onDone}>
        {t("clear")}
      </Button>
      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title={t("deleteTitle", { count: ids.length })}
        description={t("deleteDescription")}
        confirmLabel={tc("actions.delete")}
        onConfirm={() => run.mutateAsync("delete")}
      />
    </div>
  );
}
