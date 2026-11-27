import {
  BellRingIcon,
  HashIcon,
  MailIcon,
  MessageCircleIcon,
  MessagesSquareIcon,
  MonitorSmartphoneIcon,
  PhoneCallIcon,
  SendIcon,
  SirenIcon,
  SmartphoneIcon,
  UsersIcon,
  type LucideIcon,
} from "lucide-react";

import type { AlertKind, NotificationChannelType } from "@/lib/api/types";

export type ChannelFieldKind = "text" | "secret" | "list" | "select";

export type ChannelFieldKey =
  | "webhook_url"
  | "addresses"
  | "bot_token"
  | "chat_id"
  | "routing_key"
  | "api_key"
  | "region"
  | "account_sid"
  | "auth_token"
  | "from"
  | "to";

export interface ChannelField {
  key: ChannelFieldKey;
  kind: ChannelFieldKind;
  /** For `select` fields (only the Opsgenie region). */
  options?: readonly ("us" | "eu")[];
  placeholder?: string;
  mono?: boolean;
}

export interface ChannelTypeDefinition {
  type: NotificationChannelType;
  icon: LucideIcon;
  /** PagerDuty, Opsgenie, SMS and voice calls need a paid plan. */
  advanced: boolean;
  fields: ChannelField[];
}

/** Channel types in the order they are offered, with the configuration each one needs. */
export const CHANNEL_TYPES: ChannelTypeDefinition[] = [
  {
    type: "slack",
    icon: HashIcon,
    advanced: false,
    fields: [{ key: "webhook_url", kind: "secret", placeholder: "https://hooks.slack.com/services/…", mono: true }],
  },
  {
    type: "discord",
    icon: MessageCircleIcon,
    advanced: false,
    fields: [{ key: "webhook_url", kind: "secret", placeholder: "https://discord.com/api/webhooks/…", mono: true }],
  },
  {
    type: "teams",
    icon: UsersIcon,
    advanced: false,
    fields: [{ key: "webhook_url", kind: "secret", placeholder: "https://….webhook.office.com/…", mono: true }],
  },
  {
    type: "google_chat",
    icon: MessagesSquareIcon,
    advanced: false,
    fields: [
      { key: "webhook_url", kind: "secret", placeholder: "https://chat.googleapis.com/v1/spaces/…", mono: true },
    ],
  },
  {
    type: "telegram",
    icon: SendIcon,
    advanced: false,
    fields: [
      { key: "bot_token", kind: "secret", placeholder: "123456789:AA…", mono: true },
      { key: "chat_id", kind: "text", placeholder: "-1001234567890", mono: true },
    ],
  },
  {
    type: "email",
    icon: MailIcon,
    advanced: false,
    fields: [{ key: "addresses", kind: "list", placeholder: "ops@example.com" }],
  },
  {
    // Native notifications on the devices that turned them on: nothing to
    // configure here, the per-device switch on the settings page holds them.
    type: "push",
    icon: MonitorSmartphoneIcon,
    advanced: false,
    fields: [],
  },
  {
    type: "pagerduty",
    icon: SirenIcon,
    advanced: true,
    fields: [{ key: "routing_key", kind: "secret", mono: true }],
  },
  {
    type: "opsgenie",
    icon: BellRingIcon,
    advanced: true,
    fields: [
      { key: "api_key", kind: "secret", mono: true },
      { key: "region", kind: "select", options: ["us", "eu"] },
    ],
  },
  {
    type: "sms",
    icon: SmartphoneIcon,
    advanced: true,
    fields: [
      { key: "account_sid", kind: "text", placeholder: "AC…", mono: true },
      { key: "auth_token", kind: "secret", mono: true },
      { key: "from", kind: "text", placeholder: "+15005550006", mono: true },
      { key: "to", kind: "list", placeholder: "+905551112233", mono: true },
    ],
  },
  {
    type: "voice",
    icon: PhoneCallIcon,
    advanced: true,
    fields: [
      { key: "account_sid", kind: "text", placeholder: "AC…", mono: true },
      { key: "auth_token", kind: "secret", mono: true },
      { key: "from", kind: "text", placeholder: "+15005550006", mono: true },
      { key: "to", kind: "list", placeholder: "+905551112233", mono: true },
    ],
  },
];

export function channelType(type: NotificationChannelType): ChannelTypeDefinition {
  return CHANNEL_TYPES.find((definition) => definition.type === type) ?? CHANNEL_TYPES[0];
}

/** Alerts a channel can subscribe to, in the order they are listed. */
export const ALERT_KINDS: AlertKind[] = [
  "monitor.down",
  "monitor.up",
  "monitor.degraded",
  "monitor.performance_restored",
  "certificate.expiring",
  "domain.expiring",
  "incident.escalated",
  "monitor.flapping",
  "monitor.stable",
  "monitor.slowdown",
];

/** Message keys of the alert kinds (dots are not allowed in message keys). */
export const ALERT_KIND_KEYS = {
  "monitor.down": "monitorDown",
  "monitor.up": "monitorUp",
  "monitor.degraded": "monitorDegraded",
  "monitor.performance_restored": "monitorPerformanceRestored",
  "certificate.expiring": "certificateExpiring",
  "domain.expiring": "domainExpiring",
  "incident.escalated": "incidentEscalated",
  "monitor.flapping": "monitorFlapping",
  "monitor.stable": "monitorStable",
  "monitor.slowdown": "monitorSlowdown",
} as const satisfies Record<AlertKind, string>;
