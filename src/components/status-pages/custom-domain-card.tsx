"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ExternalLinkIcon, GlobeIcon, InfoIcon, RefreshCwIcon, TriangleAlertIcon } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { useCan, useSession } from "@/components/app/session-provider";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { CopyButton } from "@/components/copy-button";
import { Field } from "@/components/form/field";
import { RelativeTime } from "@/components/relative-time";
import { Section } from "@/components/status-pages/form-section";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { api } from "@/lib/api/client";
import { ApiError } from "@/lib/api/errors";
import type { CustomDomainStatus, Envelope, StatusPage } from "@/lib/api/types";
import { keys, useMonitoringUsage } from "@/lib/queries";
import { toastError } from "@/lib/toast-error";
import { cn } from "@/lib/utils";

/** How often a domain waiting for its DNS records is looked at again. */
const REFRESH_MS = 30_000;

const statusDots: Record<CustomDomainStatus, string> = {
  pending: "bg-paused",
  provisioning: "bg-paused",
  active: "bg-up",
  failed: "bg-down",
  suspended: "bg-pending",
};

const statusLabels: Record<CustomDomainStatus, string> = {
  pending: "text-muted-foreground",
  provisioning: "text-muted-foreground",
  active: "text-foreground",
  failed: "text-down",
  suspended: "text-muted-foreground",
};

export function CustomDomainCard({ page }: { page: StatusPage }) {
  const t = useTranslations("statusPages.domain");
  const tc = useTranslations("common");
  const queryClient = useQueryClient();
  const { organization, isAdmin } = useSession();
  const can = useCan();
  const usage = useMonitoringUsage();
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [confirmRemove, setConfirmRemove] = useState(false);

  const canManage = can("status-pages.manage");
  const allowed = usage.data?.features.status_page_custom_domain ?? false;
  const domain = page.custom_domain;
  const waiting = domain?.status === "pending" || domain?.status === "provisioning";

  // The API checks waiting domains every few minutes; show the outcome without a reload.
  useEffect(() => {
    if (!waiting) return;
    const timer = setInterval(
      () => void queryClient.invalidateQueries({ queryKey: keys.statusPage(organization.id, page.id) }),
      REFRESH_MS,
    );
    return () => clearInterval(timer);
  }, [waiting, queryClient, organization.id, page.id]);

  const applied = async (result: Envelope<StatusPage>) => {
    queryClient.setQueryData(keys.statusPage(organization.id, page.id), result.data);
    await queryClient.invalidateQueries({ queryKey: keys.statusPages(organization.id), exact: true });
  };

  const save = useMutation({
    mutationFn: () =>
      api<Envelope<StatusPage>>(`/status-pages/${page.id}/domain`, { method: "PUT", body: { domain: value } }),
    onSuccess: async (result) => {
      setValue("");
      await applied(result);
      toast.success(t("saved"));
    },
    onError: (failure) => {
      if (failure instanceof ApiError && failure.status === 422) {
        setError(failure.fieldErrors.domain?.[0] ?? failure.message);
        return;
      }
      if (failure instanceof ApiError && failure.status === 402) {
        setError(failure.message);
        return;
      }
      toastError(failure, tc);
    },
  });

  const verify = useMutation({
    mutationFn: () => api<Envelope<StatusPage>>(`/status-pages/${page.id}/domain/verify`, { method: "POST" }),
    onSuccess: async (result) => {
      await applied(result);
      if (result.data.custom_domain?.status === "active") {
        toast.success(t("activated"));
      } else {
        toast.info(t("notYet"));
      }
    },
    onError: (failure) => toastError(failure, tc),
  });

  const remove = useMutation({
    mutationFn: () => api<Envelope<StatusPage>>(`/status-pages/${page.id}/domain`, { method: "DELETE" }),
    onSuccess: async (result) => {
      await applied(result);
      toast.success(t("removed"));
    },
    onError: (failure) => toastError(failure, tc),
  });

  return (
    <Card>
      <CardContent className="grid gap-8">
        <Section title={t("title")} description={t("description")}>
          {domain ? (
            <div className="grid gap-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2">
                  <GlobeIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                  <span className="truncate font-mono text-sm font-medium">{domain.domain}</span>
                  <span
                    className={cn(
                      "inline-flex shrink-0 items-center gap-2 text-sm whitespace-nowrap",
                      statusLabels[domain.status],
                    )}
                  >
                    <span className={cn("size-2 rounded-full", statusDots[domain.status])} aria-hidden="true" />
                    {t(`status.${domain.status}`)}
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {domain.status === "active" ? (
                    <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-foreground" asChild>
                      <a href={`https://${domain.domain}`} target="_blank" rel="noreferrer">
                        <ExternalLinkIcon />
                        {t("open")}
                      </a>
                    </Button>
                  ) : null}
                  {canManage && allowed && domain.status !== "active" && domain.status !== "suspended" ? (
                    <Button size="sm" onClick={() => verify.mutate()} disabled={verify.isPending}>
                      <RefreshCwIcon className={cn(verify.isPending && "animate-spin")} />
                      {verify.isPending ? t("checking") : t("check")}
                    </Button>
                  ) : null}
                  {canManage ? (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-muted-foreground hover:text-foreground"
                      onClick={() => setConfirmRemove(true)}
                    >
                      {t("remove")}
                    </Button>
                  ) : null}
                </div>
              </div>

              {domain.status === "suspended" ? (
                <Alert>
                  <InfoIcon />
                  <AlertDescription>
                    {t("suspended")}
                    {isAdmin ? (
                      <Button asChild size="sm" className="mt-2">
                        <Link href="/plans">{tc("actions.upgrade")}</Link>
                      </Button>
                    ) : null}
                  </AlertDescription>
                </Alert>
              ) : domain.error ? (
                <Alert variant={domain.status === "failed" ? "destructive" : "default"}>
                  <TriangleAlertIcon />
                  <AlertDescription>{domain.error}</AlertDescription>
                </Alert>
              ) : null}

              {domain.status === "active" ? (
                <p className="text-sm text-muted-foreground">
                  {t.rich("activeHelp", {
                    time: () => <RelativeTime value={domain.verified_at} />,
                  })}
                </p>
              ) : domain.status !== "suspended" ? (
                <div className="grid gap-3">
                  <p className="text-sm text-muted-foreground">{t("instructions")}</p>
                  <div className="overflow-hidden rounded-lg border">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className="w-20">{t("recordType")}</TableHead>
                          <TableHead>{t("recordName")}</TableHead>
                          <TableHead>{t("recordValue")}</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {domain.dns_records.map((record) => (
                          <TableRow key={`${record.type}-${record.name}-${record.value}`}>
                            <TableCell className="align-top">
                              <span className="font-mono text-xs font-medium">{record.type}</span>
                              <p className="mt-1 text-xs whitespace-normal text-muted-foreground">
                                {t(`purpose.${record.purpose}`)}
                              </p>
                            </TableCell>
                            <TableCell className="max-w-56 align-top">
                              <div className="flex items-center gap-1">
                                <code className="min-w-0 truncate font-mono text-xs">{record.name}</code>
                                <CopyButton value={record.name} />
                              </div>
                            </TableCell>
                            <TableCell className="max-w-56 align-top">
                              <div className="flex items-center gap-1">
                                <code className="min-w-0 truncate font-mono text-xs">{record.value}</code>
                                <CopyButton value={record.value} />
                              </div>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {domain.checked_at
                      ? t.rich("lastChecked", { time: () => <RelativeTime value={domain.checked_at} /> })
                      : t("propagation")}
                  </p>
                </div>
              ) : null}
            </div>
          ) : (
            <>
              {!allowed && usage.data ? (
                <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                  <span className="font-medium text-foreground">Pro</span>
                  {t("needsPro")}
                  {isAdmin ? (
                    <Link href="/plans" className="font-medium text-foreground underline-offset-4 hover:underline">
                      {tc("actions.upgrade")}
                    </Link>
                  ) : null}
                </div>
              ) : null}
              <form
                noValidate
                onSubmit={(event) => {
                  event.preventDefault();
                  setError(null);
                  if (value.trim() === "") {
                    setError(t("required"));
                    return;
                  }
                  save.mutate();
                }}
              >
                <fieldset disabled={!canManage || !allowed || save.isPending} className="disabled:opacity-60">
                  <Field label={t("domain")} error={error ?? undefined} description={t("domainHelp")}>
                    <div className="flex gap-2">
                      <Input
                        value={value}
                        onChange={(event) => setValue(event.target.value)}
                        placeholder="status.example.com"
                        className="font-mono text-sm"
                        autoCapitalize="none"
                        autoCorrect="off"
                        spellCheck={false}
                      />
                      <Button type="submit" className="shrink-0">
                        {save.isPending ? t("adding") : t("add")}
                      </Button>
                    </div>
                  </Field>
                </fieldset>
              </form>
            </>
          )}
        </Section>
      </CardContent>

      {domain ? (
        <ConfirmDialog
          open={confirmRemove}
          onOpenChange={setConfirmRemove}
          title={t("removeTitle", { domain: domain.domain })}
          description={t("removeDescription")}
          confirmLabel={t("remove")}
          onConfirm={() => remove.mutateAsync()}
        />
      ) : null}
    </Card>
  );
}
