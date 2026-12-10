"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { useSession } from "@/components/app/session-provider";
import { api } from "@/lib/api/client";
import { ApiError } from "@/lib/api/errors";
import type {
  AuditLog,
  Envelope,
  Incident,
  EscalationPolicy,
  IncidentStatus,
  MaintenanceWindow,
  Invitation,
  Monitor,
  MonitorCheck,
  MonitorPerformance,
  MonitoringSettings,
  MonitoringUsage,
  MonitorStatus,
  MonitorType,
  NotificationChannel,
  OnCallSchedule,
  Organization,
  OrganizationSettings,
  Paginated,
  Permission,
  Plan,
  ReportOverview,
  PushConfig,
  Role,
  StatusPage,
  PlanChangePreview,
  Subscription,
  Uptime,
  Usage,
  Webhook,
  WebhookDelivery,
} from "@/lib/api/types";

/** Query keys, scoped by organization so switching never shows another tenant's data. */
export const keys = {
  all: (org: string) => ["org", org] as const,
  monitors: (org: string) => ["org", org, "monitors"] as const,
  monitorList: (org: string, filters: object) => ["org", org, "monitors", "list", filters] as const,
  monitor: (org: string, id: string) => ["org", org, "monitors", "detail", id] as const,
  monitorChecks: (org: string, id: string, filters: object) =>
    ["org", org, "monitors", "detail", id, "checks", filters] as const,
  reportOverview: (org: string, params: object) => ["org", org, "reports", "overview", params] as const,
  monitoringSettings: (org: string) => ["org", org, "monitoring-settings"] as const,
  monitorPerformance: (org: string, id: string, period: string) =>
    ["org", org, "monitors", id, "performance", period] as const,
  monitorUptime: (org: string, id: string, days: number) =>
    ["org", org, "monitors", "detail", id, "uptime", days] as const,
  incidents: (org: string) => ["org", org, "incidents"] as const,
  incidentList: (org: string, filters: object) => ["org", org, "incidents", "list", filters] as const,
  incident: (org: string, id: string) => ["org", org, "incidents", "detail", id] as const,
  statusPages: (org: string) => ["org", org, "status-pages"] as const,
  statusPage: (org: string, id: string) => ["org", org, "status-pages", id] as const,
  usage: (org: string) => ["org", org, "usage"] as const,
  monitoringUsage: (org: string) => ["org", org, "usage", "monitoring"] as const,
  subscription: (org: string) => ["org", org, "subscription"] as const,
  planChangePreview: (org: string, planId: string) => ["org", org, "subscription", "preview", planId] as const,
  organization: (org: string) => ["org", org, "organization"] as const,
  settings: (org: string) => ["org", org, "settings"] as const,
  roles: (org: string) => ["org", org, "roles"] as const,
  permissions: (org: string) => ["org", org, "permissions"] as const,
  invitations: (org: string) => ["org", org, "invitations"] as const,
  onCallSchedules: (org: string) => ["org", org, "on-call-schedules"] as const,
  escalationPolicies: (org: string) => ["org", org, "escalation-policies"] as const,
  maintenanceWindows: (org: string) => ["org", org, "maintenance-windows"] as const,
  notificationChannels: (org: string) => ["org", org, "notification-channels"] as const,
  notificationChannel: (org: string, id: string) => ["org", org, "notification-channels", id] as const,
  webhooks: (org: string) => ["org", org, "webhooks"] as const,
  webhook: (org: string, id: string) => ["org", org, "webhooks", id] as const,
  webhookDeliveries: (org: string, id: string, filters: object) =>
    ["org", org, "webhooks", id, "deliveries", filters] as const,
  webhookEvents: (org: string) => ["org", org, "webhook-events"] as const,
  auditLogs: (org: string, filters: object) => ["org", org, "audit-logs", filters] as const,
  auditEvents: (org: string) => ["org", org, "audit-events"] as const,
  pushConfig: ["push-config"] as const,
  plans: ["plans"] as const,
  user: ["user"] as const,
};

function useOrg() {
  return useSession().organization.id;
}

export interface MonitorFilters {
  search?: string;
  status?: MonitorStatus;
  type?: MonitorType;
  paused?: boolean;
  tag?: string;
  page?: number;
  per_page?: number;
  /** Adds each monitor's 30-day uptime, instead of one request per row. */
  include?: "uptime";
  /** Only monitors whose TLS certificate or domain expires within this many days (1–120), or has expired. */
  expiring_within?: number;
}

export function useMonitors(filters: MonitorFilters = {}, options: { refetchInterval?: number } = {}) {
  const org = useOrg();

  return useQuery({
    queryKey: keys.monitorList(org, filters),
    queryFn: ({ signal }) =>
      api<Paginated<Monitor>>("/monitors", {
        signal,
        query: { ...filters, paused: filters.paused === undefined ? undefined : filters.paused ? 1 : 0 },
      }),
    placeholderData: keepPreviousData,
    refetchInterval: options.refetchInterval ?? 30_000,
  });
}

export function useMonitor(id: string) {
  const org = useOrg();

  return useQuery({
    queryKey: keys.monitor(org, id),
    queryFn: ({ signal }) => api<Envelope<Monitor>>(`/monitors/${id}`, { signal }).then((result) => result.data),
    refetchInterval: 30_000,
    enabled: id !== "",
  });
}

export function useMonitorChecks(id: string, filters: { status?: "up" | "down"; page?: number; per_page?: number }) {
  const org = useOrg();

  return useQuery({
    queryKey: keys.monitorChecks(org, id, filters),
    queryFn: ({ signal }) => api<Paginated<MonitorCheck>>(`/monitors/${id}/checks`, { signal, query: filters }),
    placeholderData: keepPreviousData,
    refetchInterval: 60_000,
  });
}

export function useMonitorUptime(id: string, days: number, options: { enabled?: boolean } = {}) {
  const org = useOrg();

  return useQuery({
    queryKey: keys.monitorUptime(org, id, days),
    queryFn: ({ signal }) =>
      api<Envelope<Uptime>>(`/monitors/${id}/uptime`, { signal, query: { days } }).then((result) => result.data),
    staleTime: 5 * 60_000,
    enabled: options.enabled ?? true,
  });
}

export function useMonitorPerformance(id: string, period: MonitorPerformance["period"]) {
  const org = useOrg();

  return useQuery({
    queryKey: keys.monitorPerformance(org, id, period),
    queryFn: ({ signal }) =>
      api<Envelope<MonitorPerformance>>(`/monitors/${id}/performance`, { signal, query: { period } }).then(
        (result) => result.data,
      ),
    staleTime: 5 * 60_000,
  });
}

export interface ReportParams {
  from: string;
  to: string;
  tag?: string;
  /** Narrows the report to one monitor. */
  monitor?: string;
  compare: boolean;
}

/** The whole reports page for one range: the previous render stays on screen while the next loads. */
export function useReportOverview(params: ReportParams, options: { enabled?: boolean } = {}) {
  const org = useOrg();

  return useQuery<ReportOverview>({
    enabled: options.enabled ?? true,
    queryKey: keys.reportOverview(org, params),
    queryFn: ({ signal }) =>
      api<Envelope<ReportOverview>>("/reports/overview", {
        signal,
        query: {
          from: params.from,
          to: params.to,
          tag: params.tag,
          monitor: params.monitor,
          compare: params.compare ? 1 : 0,
        },
      }).then((result) => result.data),
    // The last figures stay on screen while a filter changes, but never another monitor's.
    placeholderData: (previous, query) =>
      (query?.queryKey[4] as ReportParams | undefined)?.monitor === params.monitor ? previous : undefined,
    staleTime: 60_000,
  });
}

export function useMonitoringSettings() {
  const org = useOrg();

  return useQuery({
    queryKey: keys.monitoringSettings(org),
    queryFn: ({ signal }) =>
      api<Envelope<MonitoringSettings>>("/monitoring/settings", { signal }).then((result) => result.data),
  });
}

export interface IncidentFilters {
  status?: IncidentStatus;
  monitor_id?: string;
  /** Incidents of deleted monitors are left out unless this is true. */
  include_deleted?: boolean;
  page?: number;
  per_page?: number;
}

export function useIncidents(filters: IncidentFilters = {}) {
  const org = useOrg();

  return useQuery({
    queryKey: keys.incidentList(org, filters),
    queryFn: ({ signal }) => api<Paginated<Incident>>("/incidents", { signal, query: { ...filters } }),
    placeholderData: keepPreviousData,
    refetchInterval: 30_000,
  });
}

export function useIncident(id: string) {
  const org = useOrg();

  return useQuery({
    queryKey: keys.incident(org, id),
    queryFn: ({ signal }) => api<Envelope<Incident>>(`/incidents/${id}`, { signal }).then((result) => result.data),
    refetchInterval: 30_000,
  });
}

export function useOpenIncidentCount() {
  const org = useOrg();

  return useQuery({
    queryKey: keys.incidentList(org, { status: "open", per_page: 1 }),
    queryFn: ({ signal }) => api<Paginated<Incident>>("/incidents", { signal, query: { status: "open", per_page: 1 } }),
    select: (result) => result.meta.total,
    refetchInterval: 60_000,
  });
}

export function useStatusPages() {
  const org = useOrg();

  return useQuery({
    queryKey: keys.statusPages(org),
    queryFn: ({ signal }) => api<Envelope<StatusPage[]>>("/status-pages", { signal }).then((result) => result.data),
  });
}

export function useStatusPage(id: string) {
  const org = useOrg();

  return useQuery({
    queryKey: keys.statusPage(org, id),
    queryFn: ({ signal }) => api<Envelope<StatusPage>>(`/status-pages/${id}`, { signal }).then((result) => result.data),
  });
}

export function useMonitoringUsage() {
  const org = useOrg();

  return useQuery({
    queryKey: keys.monitoringUsage(org),
    queryFn: ({ signal }) =>
      api<Envelope<MonitoringUsage>>("/monitoring/usage", { signal }).then((result) => result.data),
    staleTime: 60_000,
  });
}

export function useUsage() {
  const org = useOrg();

  return useQuery({
    queryKey: keys.usage(org),
    queryFn: ({ signal }) => api<Envelope<Usage>>("/usage", { signal }).then((result) => result.data),
  });
}

export function useSubscription() {
  const org = useOrg();

  return useQuery({
    queryKey: keys.subscription(org),
    // No active subscription answers 404.
    queryFn: ({ signal }) =>
      api<Envelope<Subscription>>("/subscriptions", { signal })
        .then((result): Subscription | null => result.data)
        .catch((error: unknown) => {
          if (error instanceof ApiError && error.isNotFound) return null;
          throw error;
        }),
    staleTime: 60_000,
  });
}

/**
 * What switching the paid subscription to the plan would charge at once, or
 * null when the plan goes through checkout or the provider cannot tell.
 * Always fetched fresh: the amount changes as the billing period runs.
 */
export function usePlanChangePreview(planId: string | null) {
  const org = useOrg();

  return useQuery({
    queryKey: keys.planChangePreview(org, planId ?? ""),
    queryFn: ({ signal }) =>
      api<Envelope<PlanChangePreview | null>>("/subscriptions/preview", {
        method: "POST",
        body: { plan_id: planId },
        signal,
      }).then((result) => result.data),
    enabled: planId !== null,
    staleTime: 0,
    gcTime: 0,
    retry: false,
  });
}

export function usePlans() {
  return useQuery({
    queryKey: keys.plans,
    queryFn: ({ signal }) =>
      api<Envelope<Plan[]>>("/plans", { signal, organizationId: null }).then((result) => result.data),
    staleTime: 10 * 60_000,
  });
}

export function useOrganization() {
  const org = useOrg();

  return useQuery({
    queryKey: keys.organization(org),
    queryFn: ({ signal }) =>
      api<Envelope<Organization>>(`/organizations/${org}`, { signal }).then((result) => result.data),
  });
}

export function useOrganizationSettings() {
  const org = useOrg();

  return useQuery({
    queryKey: keys.settings(org),
    queryFn: ({ signal }) =>
      api<Envelope<OrganizationSettings>>(`/organizations/${org}/settings`, { signal }).then((result) => result.data),
  });
}

export function useRoles() {
  const org = useOrg();

  return useQuery({
    queryKey: keys.roles(org),
    queryFn: ({ signal }) => api<Envelope<Role[]>>("/roles", { signal }).then((result) => result.data),
  });
}

export function usePermissions() {
  const org = useOrg();

  return useQuery({
    queryKey: keys.permissions(org),
    queryFn: ({ signal }) =>
      api<Envelope<Permission[]>>("/permissions", { signal, query: { per_page: 100 } }).then((result) => result.data),
  });
}

export function useInvitations(options: { enabled?: boolean } = {}) {
  const org = useOrg();

  return useQuery({
    queryKey: keys.invitations(org),
    queryFn: ({ signal }) =>
      api<Paginated<Invitation>>("/invitations", { signal, query: { status: "pending", per_page: 100 } }),
    enabled: options.enabled ?? true,
  });
}

export function useOnCallSchedules() {
  const org = useOrg();

  return useQuery({
    queryKey: keys.onCallSchedules(org),
    queryFn: ({ signal }) =>
      api<Envelope<OnCallSchedule[]>>("/on-call-schedules", { signal }).then((result) => result.data),
  });
}

export function useEscalationPolicies() {
  const org = useOrg();

  return useQuery({
    queryKey: keys.escalationPolicies(org),
    queryFn: ({ signal }) =>
      api<Envelope<EscalationPolicy[]>>("/escalation-policies", { signal }).then((result) => result.data),
  });
}

export function useMaintenanceWindows() {
  const org = useOrg();

  return useQuery({
    queryKey: keys.maintenanceWindows(org),
    queryFn: ({ signal }) =>
      api<Envelope<MaintenanceWindow[]>>("/maintenance-windows", { signal }).then((result) => result.data),
    refetchInterval: 60_000,
  });
}

export function useNotificationChannels() {
  const org = useOrg();

  return useQuery({
    queryKey: keys.notificationChannels(org),
    queryFn: ({ signal }) =>
      api<Envelope<NotificationChannel[]>>("/notification-channels", { signal }).then((result) => result.data),
  });
}

/** Whether this server can send web push (it cannot without the VAPID keys). */
export function usePushConfig() {
  return useQuery({
    queryKey: keys.pushConfig,
    queryFn: ({ signal }) => api<Envelope<PushConfig>>("/push/config", { signal }).then((result) => result.data),
    staleTime: 5 * 60_000,
  });
}

export function useNotificationChannel(id: string) {
  const org = useOrg();

  return useQuery({
    queryKey: keys.notificationChannel(org, id),
    queryFn: ({ signal }) =>
      api<Envelope<NotificationChannel>>(`/notification-channels/${id}`, { signal }).then((result) => result.data),
  });
}

export function useWebhooks() {
  const org = useOrg();

  return useQuery({
    queryKey: keys.webhooks(org),
    queryFn: ({ signal }) => api<Paginated<Webhook>>("/webhooks", { signal, query: { per_page: 100 } }),
  });
}

export function useWebhook(id: string) {
  const org = useOrg();

  return useQuery({
    queryKey: keys.webhook(org, id),
    queryFn: ({ signal }) => api<Envelope<Webhook>>(`/webhooks/${id}`, { signal }).then((result) => result.data),
  });
}

export function useWebhookDeliveries(id: string, filters: { page: number; status?: WebhookDelivery["status"] }) {
  const org = useOrg();

  return useQuery({
    queryKey: keys.webhookDeliveries(org, id, filters),
    queryFn: ({ signal }) =>
      api<Paginated<WebhookDelivery>>(`/webhooks/${id}/deliveries`, { signal, query: { ...filters, per_page: 20 } }),
    placeholderData: keepPreviousData,
  });
}

export function useWebhookEvents() {
  const org = useOrg();

  return useQuery({
    queryKey: keys.webhookEvents(org),
    queryFn: ({ signal }) => api<Envelope<string[]>>("/webhooks/events", { signal }).then((result) => result.data),
    staleTime: 10 * 60_000,
  });
}

export interface AuditFilters {
  event?: string;
  user_id?: string;
  /** ISO instants; the API compares them with each entry's time. */
  from?: string;
  to?: string;
  page?: number;
  per_page?: number;
}

export function useAuditLogs(filters: AuditFilters) {
  const org = useOrg();

  return useQuery({
    queryKey: keys.auditLogs(org, filters),
    queryFn: ({ signal }) => api<Paginated<AuditLog>>("/audit-logs", { signal, query: { ...filters } }),
    placeholderData: keepPreviousData,
  });
}

export function useAuditEvents() {
  const org = useOrg();

  return useQuery({
    queryKey: keys.auditEvents(org),
    queryFn: ({ signal }) => api<Envelope<string[]>>("/audit-logs/events", { signal }).then((result) => result.data),
    staleTime: 5 * 60_000,
  });
}
