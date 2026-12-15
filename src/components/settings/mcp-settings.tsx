"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { PlugIcon } from "lucide-react";
import { type Messages, useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";

import { useSession } from "@/components/app/session-provider";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { CopyField } from "@/components/copy-button";
import { EmptyState } from "@/components/empty-state";
import { Pagination } from "@/components/pagination";
import { QueryError } from "@/components/query-error";
import { RelativeTime } from "@/components/relative-time";
import { McpApprovals } from "@/components/settings/mcp-approvals";
import { SettingsCard } from "@/components/settings/settings-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { api } from "@/lib/api/client";
import type { Envelope, PaginationMeta } from "@/lib/api/types";
import { toastError } from "@/lib/toast-error";

interface Eligibility {
  eligible: boolean;
  available: boolean;
  server_url?: string | null;
}

interface Connection {
  id: string;
  client_name: string;
  permissions: string[];
  last_used_at: string | null;
  revoked_at: string | null;
}

type ConnectionPage = PaginationMeta & { data: Connection[] };

const connectionsKey = (organizationId: string, userId: string) =>
  ["org", organizationId, "mcp", userId, "connections"] as const;

export function McpSettings() {
  const { organization, user } = useSession();
  return (
    <McpOrganizationSettings key={`${organization.id}:${user.id}`} organizationId={organization.id} userId={user.id} />
  );
}

function McpOrganizationSettings({ organizationId, userId }: { organizationId: string; userId: string }) {
  const t = useTranslations("mcp");
  const [page, setPage] = useState(1);
  const listKey = connectionsKey(organizationId, userId);

  const eligibility = useQuery({
    queryKey: ["org", organizationId, "mcp", userId, "eligibility"],
    queryFn: async ({ signal }) =>
      (await api<Envelope<Eligibility>>("/mcp/eligibility", { signal, organizationId })).data,
  });

  const connections = useQuery({
    queryKey: [...listKey, page],
    queryFn: ({ signal }) => api<ConnectionPage>("/mcp/connections", { organizationId, signal, query: { page } }),
  });

  const serverUrl = eligibility.data?.eligible && eligibility.data?.available ? eligibility.data.server_url : null;

  return (
    <div className="grid gap-6">
      <SettingsCard title={t("title")} description={t("description")}>
        {eligibility.isError ? (
          <QueryError error={eligibility.error} onRetry={() => eligibility.refetch()} />
        ) : eligibility.isPending ? (
          <Skeleton className="h-10 w-full" />
        ) : !eligibility.data.eligible ? (
          <p className="rounded-md border bg-muted/40 p-3 text-sm text-muted-foreground">{t("paymentRequired")}</p>
        ) : serverUrl ? (
          <div className="grid gap-2">
            <span className="text-sm font-medium">{t("serverUrl")}</span>
            <CopyField value={serverUrl} label={t("copyServerUrl")} />
            <p className="text-sm text-muted-foreground">{t("setup")}</p>
          </div>
        ) : (
          <p className="rounded-md border bg-muted/40 p-3 text-sm text-muted-foreground">{t("unavailable")}</p>
        )}
      </SettingsCard>

      <SettingsCard title={t("connectionsTitle")} description={t("connectionsDescription")}>
        {connections.isError ? (
          <QueryError error={connections.error} onRetry={() => connections.refetch()} />
        ) : connections.isPending ? (
          <div className="grid gap-2">
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-14 w-full" />
          </div>
        ) : connections.data.data.length === 0 ? (
          <EmptyState icon={PlugIcon} title={t("emptyTitle")} description={t("emptyDescription")} />
        ) : (
          <>
            <ul className="divide-y overflow-hidden rounded-md border">
              {connections.data.data.map((connection) => (
                <ConnectionRow
                  key={connection.id}
                  connection={connection}
                  organizationId={organizationId}
                  userId={userId}
                />
              ))}
            </ul>
            <Pagination meta={connections.data} onPageChange={setPage} />
          </>
        )}
      </SettingsCard>
      <McpApprovals organizationId={organizationId} userId={userId} />
    </div>
  );
}

function ConnectionRow({
  connection,
  organizationId,
  userId,
}: {
  connection: Connection;
  organizationId: string;
  userId: string;
}) {
  const t = useTranslations("mcp");
  const common = useTranslations("common");
  const cache = useQueryClient();
  const [selected, setSelected] = useState<string[] | null>(null);
  const [confirmRevoke, setConfirmRevoke] = useState(false);
  const path = `/mcp/connections/${encodeURIComponent(connection.id)}`;

  const save = useMutation({
    mutationFn: (permissions: string[]) =>
      api<Envelope<Connection>>(path, { method: "PATCH", organizationId, body: { permissions } }),
    onSuccess: async () => {
      await cache.invalidateQueries({ queryKey: connectionsKey(organizationId, userId) });
      setSelected(null);
      toast.success(t("saved"));
    },
    onError: (error) => toastError(error, common),
  });

  const revoke = useMutation({
    mutationFn: () => api<null>(path, { method: "DELETE", organizationId }),
    onSuccess: async () => {
      await cache.invalidateQueries({ queryKey: connectionsKey(organizationId, userId) });
      toast.success(t("revokedToast"));
    },
    onError: (error) => toastError(error, common),
  });

  return (
    <li className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 p-4">
      <div className="grid min-w-0 gap-1">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <span className="text-sm font-medium break-all">{connection.client_name}</span>
          {connection.revoked_at ? <Badge variant="secondary">{t("revoked")}</Badge> : null}
        </div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
          <span>{t("permissionCount", { count: connection.permissions.length })}</span>
          <span className="flex gap-1">
            {t("lastUsed")} <RelativeTime value={connection.last_used_at} />
          </span>
        </div>
      </div>
      {!connection.revoked_at ? (
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={() => setSelected(connection.permissions)}>
            {t("manage")}
          </Button>
          <Button variant="ghost" size="sm" className="text-destructive" onClick={() => setConfirmRevoke(true)}>
            {t("revoke")}
          </Button>
        </div>
      ) : null}

      <Sheet
        open={selected !== null && !connection.revoked_at}
        onOpenChange={(open) => !open && !save.isPending && setSelected(null)}
      >
        <SheetContent closeLabel={common("actions.close")} className="flex w-full max-w-full flex-col sm:max-w-md">
          <SheetHeader>
            <SheetTitle>{t("manageTitle", { client: connection.client_name })}</SheetTitle>
            <SheetDescription>{t("manageDescription")}</SheetDescription>
          </SheetHeader>
          <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-4">
            <fieldset disabled={save.isPending} className="divide-y rounded-md border">
              <legend className="sr-only">{t("permissions")}</legend>
              {connection.permissions.map((permission) => (
                <label key={permission} className="flex cursor-pointer items-center gap-3 p-3 text-sm">
                  <Checkbox
                    checked={selected?.includes(permission) ?? false}
                    onCheckedChange={(checked) =>
                      setSelected((current) => {
                        if (current === null) return null;
                        return checked === true
                          ? [...current, permission]
                          : current.filter((item) => item !== permission);
                      })
                    }
                  />
                  <PermissionLabel permission={permission} />
                </label>
              ))}
              {connection.permissions.length === 0 ? (
                <p className="p-3 text-sm text-muted-foreground">{t("noPermissions")}</p>
              ) : null}
            </fieldset>
          </div>
          <div className="flex justify-end gap-2 border-t p-4">
            <Button variant="outline" disabled={save.isPending} onClick={() => setSelected(null)}>
              {common("actions.cancel")}
            </Button>
            <Button
              disabled={save.isPending || selected === null || selected.length === connection.permissions.length}
              onClick={() => selected !== null && save.mutate(selected)}
            >
              {common("actions.save")}
            </Button>
          </div>
        </SheetContent>
      </Sheet>

      <ConfirmDialog
        open={confirmRevoke}
        onOpenChange={setConfirmRevoke}
        title={t("revokeTitle", { client: connection.client_name })}
        description={t("revokeDescription")}
        confirmLabel={t("revoke")}
        onConfirm={revoke.mutateAsync}
      />
    </li>
  );
}

function PermissionLabel({ permission }: { permission: string }) {
  const t = useTranslations("mcp");
  const [module, access, ...rest] = permission.split(".");
  const moduleKey = `modules.${module}` as `modules.${keyof Messages["mcp"]["modules"]}`;

  if (rest.length || (access !== "read" && access !== "write") || !t.has(moduleKey)) {
    return <span>{permission}</span>;
  }

  return <span>{t("modulePermission", { module: t(moduleKey), access: t(access) })}</span>;
}
