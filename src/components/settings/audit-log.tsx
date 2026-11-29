"use client";

import { ScrollTextIcon } from "lucide-react";
import { type Messages, useFormatter, useTranslations } from "next-intl";
import { useState } from "react";

import { CopyButton } from "@/components/copy-button";
import { EmptyState } from "@/components/empty-state";
import { Pagination } from "@/components/pagination";
import { QueryError } from "@/components/query-error";
import { SettingsCard } from "@/components/settings/settings-card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { AuditLog as AuditEntry } from "@/lib/api/types";
import { initials } from "@/lib/format";
import { useAuditEvents, useAuditLogs, useOrganization } from "@/lib/queries";

const ALL = "all";

/** Translation keys of the events the product records, by event name. */
const EVENT_KEYS: Record<string, keyof Messages["audit"]["events"]> = {
  "monitor.down": "monitorDown",
  "monitor.up": "monitorUp",
  "monitor.paused_by_plan": "monitorPausedByPlan",
  "monitors.store": "monitorCreated",
  "monitors.update": "monitorUpdated",
  "monitors.destroy": "monitorDeleted",
  "monitors.pause": "monitorPaused",
  "monitors.resume": "monitorResumed",
  "monitors.bulk": "monitorsBulkUpdated",
  "monitors.import": "monitorsImported",
  "monitoring.settings.update": "monitoringSettingsUpdated",
  "incidents.acknowledge": "incidentAcknowledged",
  "incidents.update": "incidentRenamed",
  "incidents.updates.store": "incidentUpdatePosted",
  "incidents.updates.update": "incidentUpdateEdited",
  "incidents.updates.destroy": "incidentUpdateDeleted",
  "incidents.postmortem": "postmortemPublished",
  "maintenance-windows.store": "maintenanceCreated",
  "maintenance-windows.update": "maintenanceUpdated",
  "maintenance-windows.destroy": "maintenanceDeleted",
  "notification-channels.store": "notificationChannelCreated",
  "notification-channels.update": "notificationChannelUpdated",
  "notification-channels.destroy": "notificationChannelDeleted",
  "notification-channels.test": "notificationChannelTested",
  "escalation-policies.store": "escalationPolicyCreated",
  "escalation-policies.update": "escalationPolicyUpdated",
  "escalation-policies.destroy": "escalationPolicyDeleted",
  "on-call-schedules.store": "onCallScheduleCreated",
  "on-call-schedules.update": "onCallScheduleUpdated",
  "on-call-schedules.destroy": "onCallScheduleDeleted",
  "on-call-schedules.overrides.store": "onCallOverrideCreated",
  "on-call-schedules.overrides.destroy": "onCallOverrideDeleted",
  "status-pages.store": "statusPageCreated",
  "status-pages.update": "statusPageUpdated",
  "status-pages.destroy": "statusPageDeleted",
  "status-pages.subscribers.destroy": "statusPageSubscriberRemoved",
  "status-pages.domain.update": "customDomainSet",
  "status-pages.domain.verify": "customDomainChecked",
  "status-pages.domain.destroy": "customDomainRemoved",
  "organizations.store": "organizationCreated",
  "organizations.update": "organizationUpdated",
  "organizations.destroy": "organizationDeleted",
  "organizations.settings.update": "settingsUpdated",
  "organizations.users.store": "memberAdded",
  "organizations.users.destroy": "memberRemoved",
  "organizations.users.role.update": "memberRoleChanged",
  "invitations.store": "invitationSent",
  "invitations.cancel": "invitationCanceled",
  "invitations.accept": "invitationAccepted",
  "invitations.reject": "invitationDeclined",
  "roles.store": "roleCreated",
  "roles.update": "roleUpdated",
  "roles.destroy": "roleDeleted",
  "permissions.store": "permissionCreated",
  "permissions.update": "permissionUpdated",
  "permissions.destroy": "permissionDeleted",
  "roles.permissions.attach": "permissionGranted",
  "roles.permissions.detach": "permissionRevoked",
  "users.roles.assign": "roleAssigned",
  "users.roles.remove": "roleUnassigned",
  "subscriptions.subscribe": "planChanged",
  "subscriptions.cancel": "subscriptionCanceled",
  "subscription.granted": "planGranted",
  "subscriptions.portal": "billingPortalOpened",
  "webhooks.store": "webhookCreated",
  "webhooks.update": "webhookUpdated",
  "webhooks.destroy": "webhookDeleted",
  "2fa.enable": "twoFactorStarted",
  "2fa.confirm": "twoFactorEnabled",
  "2fa.disable": "twoFactorDisabled",
  "2fa.recovery-codes.regenerate": "recoveryCodesRegenerated",
  "auth.password.update": "passwordChanged",
  "auth.profile.update": "profileUpdated",
  "auth.verification.send": "verificationEmailSent",
  "auth.logout": "signedOut",
  "gdpr.request-deletion": "accountDeletionRequested",
  "gdpr.cancel-deletion": "accountDeletionCanceled",
  "gdpr.delete": "accountDeleted",
};

function useEventLabel() {
  const t = useTranslations("audit.events");
  return (event: string) => (Object.hasOwn(EVENT_KEYS, event) ? t(EVENT_KEYS[event]) : event);
}

/** The start or end of a calendar day in the viewer's time zone, as an ISO instant. */
function dayBoundary(date: string, end: boolean): string {
  return new Date(`${date}T${end ? "23:59:59.999" : "00:00:00"}`).toISOString();
}

export function AuditLog() {
  const t = useTranslations("audit");
  const format = useFormatter();
  const label = useEventLabel();
  const events = useAuditEvents();
  const organization = useOrganization();
  const [event, setEvent] = useState(ALL);
  const [userId, setUserId] = useState(ALL);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState<AuditEntry | null>(null);

  const logs = useAuditLogs({
    event: event === ALL ? undefined : event,
    user_id: userId === ALL ? undefined : userId,
    from: from ? dayBoundary(from, false) : undefined,
    to: to ? dayBoundary(to, true) : undefined,
    page,
    per_page: 25,
  });

  const filtered = event !== ALL || userId !== ALL || from !== "" || to !== "";
  const reset = () => {
    setEvent(ALL);
    setUserId(ALL);
    setFrom("");
    setTo("");
    setPage(1);
  };
  const changed =
    <T,>(setter: (value: T) => void) =>
    (value: T) => {
      setter(value);
      setPage(1);
    };

  return (
    <SettingsCard title={t("title")} description={t("description")} className="pb-2" contentClassName="px-0">
      <div className="grid gap-3 px-6 pb-4 sm:grid-cols-2 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_auto_auto] lg:items-end">
        <div className="grid gap-2">
          <Label htmlFor="audit-event">{t("filters.event")}</Label>
          <Select value={event} onValueChange={changed(setEvent)}>
            <SelectTrigger id="audit-event" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>{t("filters.allEvents")}</SelectItem>
              {(events.data ?? []).map((name) => (
                <SelectItem key={name} value={name}>
                  {label(name)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="grid gap-2">
          <Label htmlFor="audit-user">{t("filters.user")}</Label>
          <Select value={userId} onValueChange={changed(setUserId)}>
            <SelectTrigger id="audit-user" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>{t("filters.everyone")}</SelectItem>
              {(organization.data?.users ?? []).map((user) => (
                <SelectItem key={user.id} value={user.id}>
                  {user.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="grid gap-2">
          <Label htmlFor="audit-from">{t("filters.from")}</Label>
          <Input
            id="audit-from"
            type="date"
            value={from}
            max={to || undefined}
            onChange={(change) => changed(setFrom)(change.target.value)}
          />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="audit-to">{t("filters.to")}</Label>
          <Input
            id="audit-to"
            type="date"
            value={to}
            min={from || undefined}
            onChange={(change) => changed(setTo)(change.target.value)}
          />
        </div>
      </div>

      {logs.isError ? (
        <div className="px-6 pb-4">
          <QueryError error={logs.error} onRetry={() => logs.refetch()} />
        </div>
      ) : logs.isPending ? (
        <div className="grid gap-2 border-t px-6 pt-4 pb-4">
          {Array.from({ length: 6 }, (_, index) => (
            <Skeleton key={index} className="h-10" />
          ))}
        </div>
      ) : logs.data.data.length === 0 ? (
        <div className="border-t px-6 pt-4 pb-4">
          <EmptyState
            icon={ScrollTextIcon}
            title={filtered ? t("emptyFiltered") : t("empty")}
            description={filtered ? undefined : t("emptyHelp")}
            action={
              filtered ? (
                <Button variant="outline" size="sm" onClick={reset}>
                  {t("filters.reset")}
                </Button>
              ) : undefined
            }
          />
        </div>
      ) : (
        <>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-6">{t("columns.action")}</TableHead>
                <TableHead className="pr-6 sm:pr-2">{t("columns.user")}</TableHead>
                <TableHead className="hidden lg:table-cell">{t("columns.ip")}</TableHead>
                <TableHead className="hidden pr-6 text-right sm:table-cell">{t("columns.time")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody className={logs.isPlaceholderData ? "opacity-60" : undefined}>
              {logs.data.data.map((entry) => (
                <TableRow
                  key={entry.id}
                  className="cursor-pointer"
                  tabIndex={0}
                  onClick={() => setOpen(entry)}
                  onKeyDown={(keyboard) => {
                    if (keyboard.key === "Enter" || keyboard.key === " ") {
                      keyboard.preventDefault();
                      setOpen(entry);
                    }
                  }}
                >
                  <TableCell className="pl-6">
                    <span className="grid">
                      <span className="text-sm">{label(entry.event)}</span>
                      <code className="font-mono text-xs text-muted-foreground">{entry.event}</code>
                      {/* Phones have no time column; the time goes under the action. */}
                      <time dateTime={entry.created_at} className="text-xs text-muted-foreground sm:hidden">
                        {format.dateTime(new Date(entry.created_at), { dateStyle: "medium", timeStyle: "short" })}
                      </time>
                    </span>
                  </TableCell>
                  <TableCell className="pr-6 sm:pr-2">
                    <Actor entry={entry} />
                  </TableCell>
                  <TableCell className="hidden font-mono text-xs text-muted-foreground lg:table-cell">
                    {entry.ip_address ?? "—"}
                  </TableCell>
                  <TableCell className="hidden pr-6 text-right text-sm whitespace-nowrap text-muted-foreground sm:table-cell">
                    <time dateTime={entry.created_at}>
                      {format.dateTime(new Date(entry.created_at), { dateStyle: "medium", timeStyle: "short" })}
                    </time>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          {logs.data.meta.last_page > 1 ? (
            <div className="border-t px-6 pt-3 pb-2">
              <Pagination meta={logs.data.meta} onPageChange={setPage} />
            </div>
          ) : null}
        </>
      )}

      <AuditSheet entry={open} onClose={() => setOpen(null)} label={label} />
    </SettingsCard>
  );
}

function Actor({ entry }: { entry: AuditEntry }) {
  const t = useTranslations("audit");

  if (!entry.user) {
    return <span className="text-sm text-muted-foreground">{t("system")}</span>;
  }

  return (
    <span className="flex items-center gap-2">
      <Avatar className="size-6">
        <AvatarFallback className="text-[10px]">{initials(entry.user.name)}</AvatarFallback>
      </Avatar>
      <span className="truncate text-sm">{entry.user.name}</span>
    </span>
  );
}

function formatValue(value: unknown): string {
  if (value === null || value === undefined) return "—";
  if (typeof value === "string") return value;
  return JSON.stringify(value);
}

function AuditSheet({
  entry,
  onClose,
  label,
}: {
  entry: AuditEntry | null;
  onClose: () => void;
  label: (event: string) => string;
}) {
  const t = useTranslations("audit.detail");
  const tc = useTranslations("common");
  const format = useFormatter();
  // An entry with nothing changed may carry `changes: null` (or an empty list) instead of an object.
  const changes =
    entry?.changes && typeof entry.changes === "object" && !Array.isArray(entry.changes)
      ? Object.entries(entry.changes as Record<string, { old?: unknown; new?: unknown }>)
      : [];
  const metadata = entry?.metadata && Object.keys(entry.metadata).length > 0 ? entry.metadata : null;

  return (
    <Sheet open={entry !== null} onOpenChange={(next) => !next && onClose()}>
      <SheetContent
        className="w-full gap-0 sm:max-w-xl"
        closeLabel={tc("actions.close")}
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          (event.currentTarget as HTMLElement | null)?.focus();
        }}
      >
        {entry ? (
          <>
            <SheetHeader className="border-b">
              <SheetTitle>{label(entry.event)}</SheetTitle>
              <SheetDescription>
                {format.dateTime(new Date(entry.created_at), { dateStyle: "full", timeStyle: "medium" })}
              </SheetDescription>
            </SheetHeader>
            <div className="grid gap-6 overflow-y-auto p-4">
              <dl className="grid gap-4 text-sm sm:grid-cols-2">
                <div className="grid gap-1">
                  <dt className="text-muted-foreground">{t("user")}</dt>
                  <dd>{entry.user ? `${entry.user.name} · ${entry.user.email}` : t("system")}</dd>
                </div>
                <div className="grid gap-1">
                  <dt className="text-muted-foreground">{t("event")}</dt>
                  <dd className="font-mono text-xs">{entry.event}</dd>
                </div>
                <div className="grid gap-1">
                  <dt className="text-muted-foreground">{t("ip")}</dt>
                  <dd className="font-mono text-xs">{entry.ip_address ?? "—"}</dd>
                </div>
                {entry.auditable ? (
                  <div className="grid gap-1">
                    <dt className="text-muted-foreground">{t("target")}</dt>
                    <dd className="flex min-w-0 items-center gap-1">
                      <span className="truncate font-mono text-xs">
                        {entry.auditable.type} {entry.auditable.id}
                      </span>
                      <CopyButton value={entry.auditable.id} label={t("copyId")} />
                    </dd>
                  </div>
                ) : null}
                {entry.user_agent ? (
                  <div className="grid gap-1 sm:col-span-2">
                    <dt className="text-muted-foreground">{t("userAgent")}</dt>
                    <dd className="text-xs break-words text-muted-foreground">{entry.user_agent}</dd>
                  </div>
                ) : null}
              </dl>
              {changes.length > 0 ? (
                <div className="grid gap-2">
                  <h3 className="text-sm font-medium">{t("changes")}</h3>
                  <div className="overflow-x-auto rounded-md border">
                    <table className="w-full text-xs">
                      <thead className="bg-muted/50 text-left text-muted-foreground">
                        <tr>
                          <th className="px-3 py-2 font-medium">{t("field")}</th>
                          <th className="px-3 py-2 font-medium">{t("before")}</th>
                          <th className="px-3 py-2 font-medium">{t("after")}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y font-mono">
                        {changes.map(([field, change]) => (
                          <tr key={field}>
                            <td className="px-3 py-2">{field}</td>
                            <td className="px-3 py-2 break-all text-muted-foreground">{formatValue(change?.old)}</td>
                            <td className="px-3 py-2 break-all">{formatValue(change?.new)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : null}
              {metadata ? (
                <div className="grid gap-2">
                  <h3 className="text-sm font-medium">{t("metadata")}</h3>
                  <pre className="max-h-80 overflow-auto rounded-md border bg-muted/40 p-3 font-mono text-xs leading-relaxed">
                    {JSON.stringify(metadata, null, 2)}
                  </pre>
                </div>
              ) : null}
            </div>
          </>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}
