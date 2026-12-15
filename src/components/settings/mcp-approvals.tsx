"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeftIcon, ClipboardCheckIcon } from "lucide-react";
import Link from "next/link";
import { type Messages, useFormatter, useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";

import { useSession } from "@/components/app/session-provider";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { EmptyState } from "@/components/empty-state";
import { Pagination } from "@/components/pagination";
import { QueryError } from "@/components/query-error";
import { SettingsCard } from "@/components/settings/settings-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { api } from "@/lib/api/client";
import { ApiError } from "@/lib/api/errors";
import type { Envelope, PaginationMeta } from "@/lib/api/types";
import { switchOrganization } from "@/lib/session-client";
import { toastError } from "@/lib/toast-error";

interface Approval {
  id: string;
  connection_id: string;
  client_name?: string | null;
  action: string;
  status: "pending_approval" | "completed" | "expired" | "rejected";
  target: { id: string; name: string } | null;
  description?: string | null;
  preview?: Record<string, string | number | boolean | null>;
  result?: { status: string; url?: string } | null;
  expires_at: string;
}

type ApprovalPage = PaginationMeta & { data: Approval[] };

const approvalsKey = (organizationId: string, userId: string) =>
  ["org", organizationId, "mcp", userId, "approvals"] as const;

export function McpApprovals({ organizationId, userId }: { organizationId: string; userId: string }) {
  const t = useTranslations("mcp.approvals");
  const [page, setPage] = useState(1);
  const approvals = useQuery({
    queryKey: [...approvalsKey(organizationId, userId), "list", page],
    queryFn: ({ signal }) => api<ApprovalPage>("/mcp/approvals", { organizationId, signal, query: { page } }),
  });

  return (
    <SettingsCard title={t("title")} description={t("description")}>
      {approvals.isError ? (
        <QueryError error={approvals.error} onRetry={() => approvals.refetch()} />
      ) : approvals.isPending ? (
        <Skeleton className="h-14 w-full" />
      ) : approvals.data.data.length === 0 ? (
        <EmptyState icon={ClipboardCheckIcon} title={t("emptyTitle")} description={t("emptyDescription")} />
      ) : (
        <>
          <ul className="divide-y rounded-md border">
            {approvals.data.data.map((approval) => (
              <li key={approval.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                <div className="flex min-w-0 flex-wrap items-center gap-2">
                  <span className="text-sm font-medium">
                    <ApprovalTitle approval={approval} />
                  </span>
                  <ApprovalStatus status={approval.status} />
                </div>
                <Button asChild size="sm" variant="outline">
                  <Link href={`/settings/mcp/approvals/${encodeURIComponent(approval.id)}`}>{t("review")}</Link>
                </Button>
              </li>
            ))}
          </ul>
          <Pagination meta={approvals.data} onPageChange={setPage} />
        </>
      )}
    </SettingsCard>
  );
}

export function McpApprovalReview({
  id,
  organizationId,
  organizationName,
}: {
  id: string;
  organizationId?: string;
  organizationName?: string;
}) {
  const { organization, user } = useSession();
  const selectedId = organizationId ?? organization.id;
  return (
    <McpApprovalDetail
      key={`${selectedId}:${id}`}
      id={id}
      organizationId={selectedId}
      organizationName={organizationName ?? organization.name}
      userId={user.id}
    />
  );
}

function McpApprovalDetail({
  id,
  organizationId,
  organizationName,
  userId,
}: {
  id: string;
  organizationId: string;
  organizationName: string;
  userId: string;
}) {
  const t = useTranslations("mcp.approvals");
  const common = useTranslations("common");
  const cache = useQueryClient();
  const [confirm, setConfirm] = useState(false);
  const key = approvalsKey(organizationId, userId);
  const detailKey = [...key, id];
  const path = `/mcp/approvals/${encodeURIComponent(id)}`;
  const approval = useQuery({
    queryKey: detailKey,
    queryFn: async ({ signal }) => (await api<Envelope<Approval>>(path, { organizationId, signal })).data,
    refetchInterval: ({ state }) => (state.data?.status === "pending_approval" ? 30_000 : false),
  });
  const continueToBilling = useMutation({
    mutationFn: async (path: string) => {
      await switchOrganization(organizationId);
      window.location.assign(path);
    },
    onError: (error) => toastError(error, common),
  });

  const decision = useMutation({
    mutationFn: async (action: "approve" | "reject") =>
      (await api<Envelope<Approval>>(`${path}/${action}`, { method: "POST", organizationId })).data,
    onSuccess: async (record) => {
      cache.setQueryData(detailKey, record);
      await cache.invalidateQueries({ queryKey: [...key, "list"] });
      const message =
        record.status !== "completed"
          ? "rejectedToast"
          : record.action === "delete_monitor"
            ? "approvedToast"
            : record.result?.status === "user_action_required"
              ? "continueToast"
              : "approvedActionToast";
      toast.success(t(message));
    },
    onError: async (error) => {
      if (error instanceof ApiError && error.status === 409) {
        setConfirm(false);
        await approval.refetch();
        toast.error(t("conflict"));
      } else {
        toastError(error, common);
      }
    },
  });

  return (
    <div className="grid gap-4">
      <Button asChild variant="ghost" size="sm" className="w-fit">
        <Link href="/settings/mcp">
          <ArrowLeftIcon />
          {t("back")}
        </Link>
      </Button>
      <SettingsCard title={t("reviewTitle")} description={t("reviewDescription")}>
        <p className="mb-4 text-sm font-medium">{organizationName}</p>
        {approval.isError ? (
          approval.error instanceof ApiError && approval.error.status === 404 ? (
            <EmptyState title={t("notFound")} description={t("notFoundDescription")} />
          ) : (
            <QueryError error={approval.error} onRetry={() => approval.refetch()} />
          )
        ) : approval.isPending ? (
          <Skeleton className="h-24 w-full" />
        ) : (
          <ApprovalContents
            record={approval.data}
            confirm={confirm}
            setConfirm={setConfirm}
            processing={decision.isPending}
            continuing={continueToBilling.isPending}
            continueInOrganization={(path) => continueToBilling.mutate(path)}
            reject={() => decision.mutate("reject")}
            approve={() => decision.mutateAsync("approve")}
          />
        )}
      </SettingsCard>
    </div>
  );
}

type Operation = keyof Messages["mcp"]["approvals"]["operations"];
type PreviewField = keyof Messages["mcp"]["approvals"]["fields"];

function ApprovalTitle({ approval }: { approval: Approval }) {
  const t = useTranslations("mcp.approvals");
  if (approval.action === "delete_monitor" && approval.target) {
    return t("deleteMonitor", { name: approval.target.name });
  }

  const key = `operations.${approval.action as Operation}` as const;
  return t.has(key) ? t(key) : t("requestAction", { action: approval.action });
}

function ApprovalContents({
  record,
  confirm,
  setConfirm,
  processing,
  continuing,
  continueInOrganization,
  approve,
  reject,
}: {
  record: Approval;
  confirm: boolean;
  setConfirm: (open: boolean) => void;
  processing: boolean;
  continuing: boolean;
  continueInOrganization: (path: string) => void;
  approve: () => Promise<Approval>;
  reject: () => void;
}) {
  const t = useTranslations("mcp.approvals");
  const format = useFormatter();
  const monitorDeletion = record.action === "delete_monitor";
  const destructive = /^(delete|remove|cancel)_/.test(record.action);
  const approveLabel = t(monitorDeletion ? "approve" : "approveAction");
  const operationKey = `operations.${record.action as Operation}` as const;
  const preview = Object.entries(record.preview ?? {}).filter(
    (entry) => entry[1] === null || ["string", "number", "boolean"].includes(typeof entry[1]),
  );
  const nextStep =
    record.status === "completed" && record.result?.status === "user_action_required"
      ? safeHandoffPath(record.result.url)
      : null;

  return (
    <div className="grid gap-4">
      <div className="flex min-w-0 flex-wrap items-center gap-3">
        <h2 className="font-medium">
          <ApprovalTitle approval={record} />
        </h2>
        <ApprovalStatus status={record.status} />
      </div>
      {!monitorDeletion && !t.has(operationKey) && record.description ? (
        <p className="text-sm text-muted-foreground">{record.description}</p>
      ) : null}
      <dl className="grid gap-3 text-sm sm:grid-cols-2">
        {record.client_name ? (
          <div>
            <dt className="text-muted-foreground">{t("client")}</dt>
            <dd className="mt-1 break-all">{record.client_name}</dd>
          </div>
        ) : null}
        {record.target ? (
          <div>
            <dt className="text-muted-foreground">{t(monitorDeletion ? "targetId" : "resourceId")}</dt>
            <dd className="mt-1 font-mono text-xs break-all">{record.target.id}</dd>
          </div>
        ) : null}
        <div>
          <dt className="text-muted-foreground">{t("expiresAt")}</dt>
          <dd className="mt-1">
            <time dateTime={record.expires_at}>
              {format.dateTime(new Date(record.expires_at), { dateStyle: "medium", timeStyle: "short" })}
            </time>
          </dd>
        </div>
      </dl>
      {preview.length > 0 ? (
        <div className="grid gap-2 border-t pt-4">
          <h3 className="text-sm font-medium">{t("details")}</h3>
          <dl className="grid gap-2 text-sm sm:grid-cols-2">
            {preview.map(([field, value]) => {
              const key = `fields.${field as PreviewField}` as const;
              return (
                <div className="min-w-0 rounded-md border p-2.5" key={field}>
                  <dt className="break-words text-muted-foreground">
                    {t.has(key) ? t(key) : field.replaceAll("_", " ")}
                  </dt>
                  <dd className="mt-1 break-all">
                    {typeof value === "boolean" ? t(value ? "yes" : "no") : value === null ? "—" : value}
                  </dd>
                </div>
              );
            })}
          </dl>
        </div>
      ) : null}
      {nextStep ? (
        <div className="grid gap-3 border-t pt-4">
          <p className="text-sm text-muted-foreground">{t("continueDescription")}</p>
          <Button className="w-fit" disabled={continuing} onClick={() => continueInOrganization(nextStep)}>
            {t("continueInKule")}
          </Button>
        </div>
      ) : null}
      {record.status === "pending_approval" ? (
        <div className="flex flex-wrap justify-end gap-2 border-t pt-4">
          <Button variant="outline" disabled={processing} onClick={reject}>
            {t("reject")}
          </Button>
          <Button
            variant={destructive ? "destructive" : "default"}
            disabled={processing}
            onClick={() => setConfirm(true)}
          >
            {approveLabel}
          </Button>
          <ConfirmDialog
            open={confirm}
            onOpenChange={setConfirm}
            title={<ApprovalTitle approval={record} />}
            description={t(monitorDeletion ? "deleteDescription" : "confirmDescription")}
            confirmLabel={approveLabel}
            confirmVariant={destructive ? "destructive" : "default"}
            onConfirm={approve}
          />
        </div>
      ) : null}
    </div>
  );
}

function safeHandoffPath(value: string | undefined): string | null {
  if (!value || typeof window === "undefined") return null;

  try {
    const url = new URL(value, window.location.origin);
    const allowed = ["/plans", "/settings/billing"];
    return url.origin === window.location.origin &&
      !url.username &&
      !url.password &&
      !url.search &&
      !url.hash &&
      allowed.includes(url.pathname)
      ? url.pathname
      : null;
  } catch {
    return null;
  }
}

function ApprovalStatus({ status }: { status: Approval["status"] }) {
  const t = useTranslations("mcp.approvals.status");
  return <Badge variant={status === "pending_approval" ? "outline" : "secondary"}>{t(status)}</Badge>;
}
