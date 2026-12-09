/**
 * Shapes of the backend's JSON resources, written against its real responses.
 * Timestamps are ISO 8601 strings.
 */

export type Id = string;

export interface Envelope<T> {
  data: T;
  status?: "success";
  message?: string;
}

export interface PaginationMeta {
  current_page: number;
  from: number | null;
  last_page: number;
  per_page: number;
  to: number | null;
  total: number;
}

export interface Paginated<T> {
  data: T[];
  meta: PaginationMeta;
}

export interface User {
  id: Id;
  name: string;
  email: string;
  email_verified_at: string | null;
  /** The language e-mails are written in; set from the interface language. */
  locale?: string | null;
  two_factor_enabled: boolean;
  two_factor_verified: boolean;
  created_at: string;
  updated_at: string;
}

export interface OrganizationMember extends User {
  role_id: Id | null;
  joined_at: string | null;
}

export interface Organization {
  id: Id;
  name: string;
  slug: string;
  description: string | null;
  owner_id: Id;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  owner?: User;
  users_count?: number;
  users?: OrganizationMember[];
}

export interface OrganizationSettings {
  id: Id;
  organization_id: Id;
  timezone: string;
  locale: string;
  date_format: string;
  time_format: string;
  currency: string;
  notification_preferences: { email?: boolean; push?: boolean; sms?: boolean } | null;
  feature_flags: Record<string, boolean> | null;
  created_at: string;
  updated_at: string;
}

export interface Permission {
  id: Id;
  name: string;
  slug: string;
  description: string | null;
  organization_id: Id | null;
  created_at: string;
  updated_at: string;
  roles?: Role[];
}

export interface Role {
  id: Id;
  name: string;
  slug: string;
  description: string | null;
  is_default: boolean;
  organization_id: Id | null;
  created_at: string;
  updated_at: string;
  permissions?: Permission[];
}

export interface Invitation {
  id: Id;
  organization_id: Id;
  organization?: Pick<Organization, "id" | "name" | "slug">;
  email: string;
  invited_by: Id | null;
  role_id: Id | null;
  status: "pending" | "accepted" | "rejected" | "canceled" | "expired";
  token?: string;
  expires_at: string | null;
  accepted_at: string | null;
  is_pending: boolean;
  is_expired: boolean;
  can_be_accepted: boolean;
  created_at: string;
}

export type PlanInterval = "monthly" | "yearly" | "lifetime";

export interface Plan {
  id: Id;
  name: string;
  slug: string;
  description: string | null;
  price: number;
  formatted_price: string;
  currency: string;
  interval: PlanInterval;
  trial_days: number;
  is_active: boolean;
  /** A paid plan listed before payments open: it cannot be chosen yet. */
  coming_soon?: boolean;
  features: string[];
  limits: Record<string, number>;
  created_at: string;
}

/** What moving the paid subscription to another paid plan charges at once (POST /subscriptions/preview). */
export interface PlanChangePreview {
  /** False while trialing, or when the difference goes on the next invoice. */
  charged_now: boolean;
  /** Minor units, taxes included and the unused time credited; null when the provider cannot tell. */
  amount_due: number | null;
  /** Lowercase ISO code; null when the provider cannot tell. */
  currency: string | null;
}

export interface Subscription {
  id: Id;
  organization_id: Id;
  plan: Plan | null;
  status: "active" | "trialing" | "past_due" | "canceled" | "expired";
  stripe_status: string | null;
  quantity: number | null;
  cancel_at_period_end: boolean;
  cancel_at: string | null;
  trial_ends_at: string | null;
  starts_at: string | null;
  ends_at: string | null;
  canceled_at: string | null;
  is_active: boolean;
  is_trialing: boolean;
  is_canceled: boolean;
  is_expired: boolean;
  on_grace_period: boolean;
  /** Not billed through a payment provider: a free plan, or a plan granted by hand. */
  is_local: boolean;
  /** When a renewal payment failed; null unless past due. */
  past_due_at?: string | null;
  /** Past due, but the plan stays in effect while the payment is retried. */
  on_payment_grace_period?: boolean;
  /** When the plan stops if the payment still fails. */
  payment_grace_ends_at?: string | null;
}

export interface UsageEntry {
  current: number;
  limit: number;
  remaining: number;
  percentage: number;
  can_add: boolean;
}

export type Usage = Record<string, UsageEntry>;

export interface QuotaSummary {
  current: number;
  limit: number;
  remaining: number;
}

export interface MonitoringUsage {
  monitors: QuotaSummary;
  browser_monitors?: QuotaSummary;
  status_pages: QuotaSummary;
  notification_channels: QuotaSummary;
  checks_this_month: number;
  min_interval_seconds: number;
  check_retention_days: number;
  /** Where checks run from; one entry when there is a single region. */
  regions?: { id: string; name: string }[];
  /** Whether the server can send pings, which ping monitors need. */
  ping_available?: boolean;
  /** Whether the browser runner is configured, which browser monitors need. */
  browser_available?: boolean;
  /** Monitor types the plan and the server allow, in enum order. */
  available_types?: MonitorType[];
  features: {
    heartbeat_monitors: boolean;
    browser_checks?: boolean;
    multi_step_checks: boolean;
    status_page_branding: boolean;
    status_page_custom_domain: boolean;
    /** PagerDuty, Opsgenie and SMS channels. */
    advanced_alert_channels: boolean;
    status_page_subscribers?: boolean;
    status_page_private?: boolean;
    ai_incident_summary?: boolean;
  };
  ai_available?: boolean;
}

export type MonitorType =
  "http" | "api_flow" | "heartbeat" | "tcp" | "dns" | "ping" | "smtp" | "udp" | "grpc" | "inbound" | "browser";
export type MonitorStatus = "pending" | "up" | "degraded" | "down";
export type HttpMethod = "GET" | "HEAD" | "POST" | "PUT" | "PATCH" | "OPTIONS";

/** What a browser check may do; there is deliberately no step for custom code. */
export type BrowserStepType = "goto" | "click" | "fill" | "press" | "wait_for_text" | "expect_text" | "expect_url";

/** A step as the API accepts it. */
export interface BrowserStepInput {
  type: BrowserStepType;
  name?: string;
  url?: string;
  selector?: string;
  value?: string;
  key?: string;
  text?: string;
  /** Fill steps only: the value is never shown back once saved. */
  secret?: boolean;
}

/**
 * A step as the API returns it: secret fill values are left out entirely, so
 * `secret` being true means "a value is saved, type to replace it".
 */
export interface BrowserStep extends Omit<BrowserStepInput, "value"> {
  value?: string;
}

export type AssertionSource = "body" | "json" | "header" | "status" | "response_time";
export type AssertionComparison =
  "equals" | "not_equals" | "contains" | "not_contains" | "matches" | "less_than" | "greater_than" | "exists";

export interface ResponseAssertion {
  source: AssertionSource;
  /** A JSON path such as `$.data.status`, or a header name. */
  property?: string | null;
  comparison: AssertionComparison;
  target?: string | null;
}

export interface ApiFlowExtractionRule {
  name: string;
  from: "json" | "header" | "body_regex";
  path: string;
}

export interface ApiFlowStepConfig {
  name: string;
  method: HttpMethod;
  url: string;
  headers: Record<string, string>;
  body: string | null;
  expected_status: number | null;
  extract: ApiFlowExtractionRule[] | null;
  assertions: ResponseAssertion[];
  follow_redirects?: boolean;
}

export interface MonitorStepResult {
  name: string;
  status_code: number | null;
  response_time_ms: number;
  ok: boolean;
}

export interface MonitorStats {
  checks: number;
  failed: number;
  uptime_percentage: number | null;
  avg_response_time_ms: number | null;
}

export interface MonitorUptimeSummary {
  timezone: string;
  uptime_percentage: number | null;
  days: Pick<UptimeDay, "date" | "checks" | "failed" | "uptime_percentage">[];
}

export interface ExpirationInfo {
  /** Days before the date to alert; null turns the check off. */
  alert_days: number | null;
  expires_at: string | null;
  /** Negative once expired. */
  days_left: number | null;
  checked_at: string | null;
  error: string | null;
}

export interface Monitor {
  id: Id;
  organization_id: Id;
  name: string;
  type: MonitorType;
  url: string | null;
  method: HttpMethod;
  expected_status: number | null;
  keyword: string | null;
  request_headers?: Record<string, string>;
  request_body?: string | null;
  /** The credentials themselves are never sent back. */
  request_auth?: { type: "basic" | "bearer"; username: string | null } | null;
  follow_redirects?: boolean;
  assertions?: ResponseAssertion[];
  steps?: ApiFlowStepConfig[];
  timeout_seconds: number;
  interval_seconds: number;
  failure_threshold: number;
  /** HTTP and API flow monitors: total response time above this makes the monitor degraded. */
  degraded_threshold_ms?: number | null;
  tcp?: { host: string; port: number };
  smtp?: { host: string; port: number; security: "none" | "starttls" | "tls" };
  udp?: { host: string; port: number; payload: string | null; expect: string | null };
  grpc?: { host: string; port: number; service: string | null; tls: boolean };
  ping?: { host: string };
  dns?: { host: string; record_type: "A" | "AAAA" | "CNAME" | "MX" | "TXT" | "NS"; expected_value: string | null };
  /** Browser monitors: the steps the headless browser walks, secrets redacted. */
  browser_steps?: BrowserStep[];
  heartbeat?: {
    url: string;
    grace_seconds: number;
    allowed_ips: string[];
    last_received_at: string | null;
    /** A run that pinged /start and is still going after this long marks the monitor down. */
    max_duration_seconds?: number | null;
    /** The latest run that pinged /start. */
    last_run?: { started_at: string; running: boolean; duration_ms: number | null; exit_code: number | null } | null;
  };
  /** Incoming alerts: the token URL is the credential, the secret is write-only. */
  inbound?: {
    url: string;
    provider: "sentry" | "grafana" | "datadog" | "generic";
    secret_set: boolean;
    allowed_ips: string[];
  };
  /** HTTPS monitors only: the TLS certificate, read every six hours. */
  certificate?: ExpirationInfo & { issuer: string | null };
  /** HTTPS monitors only: the domain registration, looked up once a day when alerts are on. */
  domain?: ExpirationInfo & { registrar: string | null };
  escalation_policy_id?: Id | null;
  /** While this monitor is down, the outages of this one alert nobody. */
  parent_monitor_id?: Id | null;
  /** Set while the monitor goes down and up too often to alert on each change. */
  flapping_since?: string | null;
  /** Alert when the last hour is much slower than the week before. */
  slowdown_alerts?: boolean;
  tags?: string[];
  /** Availability objective in percent. */
  slo_target?: number | null;
  /** The regions the monitor is checked from; null means all of them. */
  regions?: string[] | null;
  /** The channels the monitor's alerts go to; empty means the default channels. Not on lists. */
  notification_channel_ids?: Id[];
  status: MonitorStatus;
  is_paused: boolean;
  consecutive_failures: number;
  last_checked_at: string | null;
  next_check_at: string | null;
  last_status_change_at: string | null;
  created_by: Id | null;
  /** Only with `include=uptime` on the list: the last 30 days in the organization's timezone. */
  uptime?: MonitorUptimeSummary;
  stats?: {
    /** With an SLO target: the error budget of the last 30 days. */
    slo?: {
      target: number;
      period_days: number;
      allowed_downtime_seconds: number;
      downtime_seconds: number;
      remaining_seconds: number;
      budget_used_percentage: number;
      met: boolean;
    };
    last_24h: MonitorStats;
    last_7d: MonitorStats;
    last_30d: MonitorStats;
  };
  created_at: string;
  updated_at: string;
}

export interface PercentileStats {
  checks: number;
  p50: number | null;
  p95: number | null;
  p99: number | null;
}

export interface MonitorPerformance {
  period: "24h" | "7d" | "30d";
  bucket_hours: number;
  /** With several regions: their ids, each bucket has their percentiles. */
  regions: string[];
  buckets: (PercentileStats & { starts_at: string; regions: Record<string, PercentileStats> })[];
  summary: PercentileStats;
}

export interface PublicIncidentHistory {
  title: string;
  slug: string;
  timezone: string;
  language: string;
  incidents: PublicStatusPage["incidents"];
}

export interface MonitorCheck {
  id: Id;
  monitor_id: Id;
  status: "up" | "down" | "unknown";
  status_code: number | null;
  response_time_ms: number | null;
  steps?: MonitorStepResult[] | null;
  error: string | null;
  /** What the server answered, for failed checks. */
  response?: { headers: Record<string, string>; body: string | null } | null;
  /** Browser monitors: whether a screenshot of the failure was kept. */
  has_screenshot?: boolean;
  /** Where the check ran, with several regions. */
  region?: string | null;
  checked_at: string;
}

export interface UptimeDay {
  date: string;
  checks: number;
  failed: number;
  uptime_percentage: number | null;
  avg_response_time_ms: number | null;
}

export interface Uptime {
  monitor_id: Id;
  timezone: string;
  uptime_percentage: number | null;
  checks: number;
  failed: number;
  days: UptimeDay[];
}

export type IncidentStatus = "open" | "resolved";

/** Where the team stands, as told to the status page visitors. */
export type IncidentUpdateStatus = "investigating" | "identified" | "monitoring" | "resolved";

export interface IncidentUpdate {
  id: Id;
  incident_id: Id;
  status: IncidentUpdateStatus;
  message: string;
  created_by: Id | null;
  created_at: string;
  updated_at: string;
}

export interface Incident {
  id: Id;
  organization_id: Id;
  monitor: { id: Id; name: string; url: string | null } | null;
  monitor_id: Id;
  /** Shown instead of the monitor's name when set. */
  title: string | null;
  status: IncidentStatus;
  cause: string | null;
  started_at: string;
  resolved_at: string | null;
  duration_seconds: number;
  acknowledged_by: Id | null;
  acknowledged_at: string | null;
  acknowledgement_note: string | null;
  /** How many steps of the escalation policy were notified. */
  escalation_step?: number;
  last_escalated_at?: string | null;
  /** Why nobody was alerted: the monitor it depends on was down, or it was flapping. */
  suppressed_reason?: "dependency" | "flapping" | null;
  suppressed_by_monitor_id?: Id | null;
  /** Markdown; shown on status pages once published. */
  postmortem?: string | null;
  postmortem_published_at?: string | null;
  /** Newest first; only on a single incident. */
  updates?: IncidentUpdate[];
  created_at: string;
  updated_at: string;
}

export type CustomDomainStatus = "pending" | "provisioning" | "active" | "failed" | "suspended";

export interface CustomDomain {
  domain: string;
  status: CustomDomainStatus;
  /** What is still missing, in the request's language. */
  error: string | null;
  dns_records: { type: string; name: string; value: string; purpose: "ownership" | "routing" | "provider" }[];
  checked_at: string | null;
  verified_at: string | null;
}

export interface StatusPage {
  id: Id;
  organization_id: Id;
  title: string;
  slug: string;
  description: string | null;
  is_public: boolean;
  public_url: string;
  /** Visitors must enter a password. */
  is_private?: boolean;
  /** The language of the page and its subscriber messages; null follows the organization. */
  language?: "en" | "tr" | null;
  subscribers_count?: number;
  branding: { logo_url: string | null; accent_color: string | null };
  custom_domain: CustomDomain | null;
  monitors: { id: Id; name: string; sort_order: number; group?: string | null }[];
  created_at: string;
  updated_at: string;
}

export type PublicOverallStatus =
  "operational" | "maintenance" | "degraded_performance" | "partial_outage" | "major_outage" | "unknown";
export type PublicMonitorStatus = "operational" | "maintenance" | "degraded" | "outage" | "unknown";

export interface PublicStatusPage {
  title: string;
  slug: string;
  description: string | null;
  /** The active custom domain the page is also served on. */
  custom_domain: string | null;
  status: PublicOverallStatus;
  branding: { logo_url: string | null; accent_color: string | null } | null;
  timezone: string;
  /** The page's language; visitors who picked another one keep theirs. */
  language?: string;
  /** Whether visitors can subscribe by e-mail. */
  subscriptions_enabled?: boolean;
  monitors: {
    id: Id;
    name: string;
    /** The heading the monitor is shown under, if any. */
    group?: string | null;
    status: PublicMonitorStatus;
    uptime_percentage: number | null;
    history: { date: string; uptime_percentage: number | null }[];
  }[];
  incidents: {
    title: string | null;
    monitor: string;
    status: IncidentStatus;
    started_at: string;
    resolved_at: string | null;
    duration_seconds: number;
    /** Published postmortem, Markdown. */
    postmortem?: string | null;
    /** Newest first. */
    updates: { status: IncidentUpdateStatus; message: string; created_at: string }[];
  }[];
  /** In progress, and announced up to 7 days ahead. */
  maintenances?: {
    title: string;
    description: string | null;
    status: "scheduled" | "in_progress";
    starts_at: string;
    ends_at: string;
    monitors: string[];
  }[];
  generated_at: string;
}

export interface ReportTotals {
  monitors: number;
  checks: number;
  uptime_percentage: number | null;
  incidents: number;
  downtime_seconds: number;
  mtta_seconds: number | null;
  mttr_seconds: number | null;
  acknowledged_percentage: number | null;
  p95_ms: number | null;
}

export type FailureKind = "http_5xx" | "http_4xx" | "no_response" | "other";

export type CauseCategory =
  "timeout" | "dns" | "tls" | "connection" | "http_5xx" | "http_4xx" | "assertion" | "heartbeat" | "browser" | "other";

export interface ReportDay {
  date: string;
  checks: number;
  failed: number;
  uptime_percentage: number | null;
  incidents: number;
  downtime_seconds: number;
  p50: number | null;
  p95: number | null;
  p99: number | null;
  failures: Record<FailureKind, number>;
}

export interface ReportErrorBudget {
  monitor_id: Id;
  name: string;
  target: number;
  allowed_seconds: number;
  downtime_seconds: number;
  remaining_seconds: number;
  used_percentage: number;
  met: boolean;
  burn: { date: string; remaining_seconds: number }[];
}

export interface ReportMonitorRow {
  monitor_id: Id;
  name: string;
  target: string | null;
  deleted: boolean;
  uptime_percentage: number | null;
  checks: number;
  failed_checks: number;
  avg_response_time_ms: number | null;
  p95_ms: number | null;
  incidents: number;
  downtime_seconds: number;
  mtta_seconds: number | null;
  mttr_seconds: number | null;
  slo_target: number | null;
  slo_met: boolean | null;
  /** Uptime of each day of the range, oldest first; null without checks. */
  daily: (number | null)[];
}

/** GET /reports/overview: every figure of the reports page for one range. */
export interface ReportOverview {
  range: {
    from: string;
    to: string;
    days: number;
    timezone: string;
    retention_days: number | null;
    data_from: string | null;
  };
  previous: { from: string; to: string } | null;
  /** `monitor` when the report is narrowed to one monitor (`?monitor=`). */
  filters: { tag: string | null; tags: string[]; monitor?: { id: Id; name: string } | null };
  totals: ReportTotals;
  previous_totals: ReportTotals | null;
  daily: ReportDay[];
  maintenance: { id: Id; title: string; starts_at: string; ends_at: string }[];
  error_budgets: ReportErrorBudget[];
  /** Incidents by weekday (Monday first) and local hour. */
  heatmap: number[][];
  causes: { category: CauseCategory; incidents: number }[];
  noisiest: { monitor_id: Id; name: string; incidents: number; downtime_seconds: number }[];
  responders: {
    user_id: Id;
    name: string | null;
    acknowledged: number;
    after_hours: number;
    mtta_seconds: number | null;
  }[];
  regions: { region: string; name: string; checks: number; uptime_percentage: number | null; p95_ms: number | null }[];
  monitors: ReportMonitorRow[];
  pdf_available: boolean;
}

export interface MonitoringSettings {
  weekly_report: boolean;
  monthly_report: boolean;
}

export interface SlaReport {
  month: string;
  timezone: string;
  from: string;
  to: string;
  totals: { monitors: number; incidents: number; downtime_seconds: number; uptime_percentage: number | null };
  monitors: {
    monitor_id: Id;
    name: string;
    target: string | null;
    uptime_percentage: number | null;
    checks: number;
    failed_checks: number;
    avg_response_time_ms: number | null;
    incidents: number;
    downtime_seconds: number;
    mttr_seconds: number | null;
    slo_target: number | null;
    slo_met: boolean | null;
  }[];
}

export interface MaintenanceWindow {
  id: Id;
  organization_id: Id;
  title: string;
  description: string | null;
  starts_at: string;
  ends_at: string;
  status: "scheduled" | "in_progress" | "completed";
  monitors: { id: Id; name: string }[];
  created_by: Id | null;
  created_at: string;
  updated_at: string;
}

export type NotificationChannelType =
  | "email"
  | "slack"
  | "discord"
  | "teams"
  | "google_chat"
  | "telegram"
  | "pagerduty"
  | "opsgenie"
  | "sms"
  | "voice"
  | "push";

/** What an alert is about; channels can subscribe to a subset. */
export type AlertKind =
  | "monitor.down"
  | "monitor.up"
  | "monitor.degraded"
  | "monitor.performance_restored"
  | "certificate.expiring"
  | "domain.expiring"
  | "incident.escalated"
  | "monitor.flapping"
  | "monitor.stable"
  | "monitor.slowdown";

export interface OnCallOverride {
  id: Id;
  user_id: Id;
  user_name: string | null;
  starts_at: string;
  ends_at: string;
  note: string | null;
  created_by: Id | null;
}

export interface OnCallSchedule {
  id: Id;
  organization_id: Id;
  name: string;
  timezone: string;
  rotation: "daily" | "weekly";
  starts_at: string;
  participants: { id: Id; name: string | null }[];
  /** The shift on now and the next three, with the overrides in place. */
  shifts: { user_id: Id; user_name: string | null; starts_at: string; ends_at: string; override_id?: Id | null }[];
  /** Overrides running now or ahead. */
  overrides?: OnCallOverride[];
  created_by: Id | null;
  created_at: string;
  updated_at: string;
}

export interface EscalationStep {
  delay_minutes: number;
  channel_ids: Id[];
  user_ids: Id[];
  schedule_ids: Id[];
}

export interface EscalationPolicy {
  id: Id;
  organization_id: Id;
  name: string;
  steps: EscalationStep[];
  monitors_count?: number;
  created_by: Id | null;
  created_at: string;
  updated_at: string;
}

export interface NotificationChannel {
  id: Id;
  organization_id: Id;
  name: string;
  type: NotificationChannelType;
  /**
   * What the type needs. Credentials come back masked (webhook URLs keep their host, tokens their last
   * four characters); leaving them out of an update keeps them.
   */
  config: Record<string, string | string[]>;
  /** null: every alert. */
  events: AlertKind[] | null;
  /** Default channels receive the alerts of monitors that pick no channel. */
  is_default: boolean;
  is_enabled: boolean;
  /** Only critical alerts are delivered between start and end ("22:00", "08:00"). */
  quiet_hours?: { start: string; end: string; timezone: string } | null;
  /** "plan" when a downgrade turned the channel off. */
  disabled_reason: "plan" | null;
  monitors_count?: number;
  last_delivery: { at: string; status: "success" | "failed"; error: string | null } | null;
  created_by: Id | null;
  created_at: string;
  updated_at: string;
}

/** Whether the server can send web push, and the public key the browser subscribes with. */
export interface PushConfig {
  enabled: boolean;
  public_key: string | null;
}

export interface Webhook {
  id: Id;
  organization_id: Id;
  name: string;
  url: string;
  events: string[];
  /** Only in the create response, and for the organization owner. */
  secret?: string;
  is_active: boolean;
  headers: Record<string, string> | null;
  timeout: number;
  retry_limit: number;
  last_triggered_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface WebhookDelivery {
  id: Id;
  webhook_id: Id;
  event_name: string;
  payload: unknown;
  status: "pending" | "success" | "failed";
  status_code: number | null;
  response_body: string | null;
  error_message: string | null;
  attempt: number;
  delivered_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface AuditLog {
  id: Id;
  event: string;
  description: string | null;
  user: Pick<User, "id" | "name" | "email"> | null;
  organization: Pick<Organization, "id" | "name"> | null;
  auditable: { type: string; id: Id } | null;
  changes: Record<string, { old: unknown; new: unknown }> | unknown[] | null;
  metadata: Record<string, unknown> | null;
  ip_address: string | null;
  user_agent: string | null;
  created_at: string;
}

export interface TwoFactorSetup {
  secret: string;
  totp_uri: string;
}

/** A way the person can prove who they are before a sensitive change. */
export type ConfirmMethod = "password" | "passkey" | "totp" | "email_code";

/** What the backend answers after a Google/GitHub callback or a confirmed link. */
export type SignInResult =
  | { result: "authenticated"; token: string; new_user?: boolean; locale?: string | null }
  | { result: "two_factor_required"; token: string }
  | { result: "link_required"; ticket: string; email: string; provider: string; methods: ConfirmMethod[] }
  | { result: "connected"; provider: string };

export interface Passkey {
  id: Id;
  name: string;
  created_at: string;
  last_used_at: string | null;
}

export interface ConnectedProvider {
  provider: "google" | "github";
  email: string | null;
  connected_at: string;
}

/** `GET /auth/sign-in-methods`. */
export interface SignInMethods {
  has_password: boolean;
  email_verified: boolean;
  two_factor_enabled: boolean;
  passkeys: Passkey[];
  providers: ConnectedProvider[];
  available_providers: ("google" | "github")[];
}
