"use client";

import { useTranslations } from "next-intl";
import { useCallback } from "react";

const EVENTS = {
  "monitor.down": "monitorDown",
  "monitor.up": "monitorUp",
  "monitor.degraded": "monitorDegraded",
  "monitor.performance_restored": "monitorPerformanceRestored",
  "incident.acknowledged": "incidentAcknowledged",
  "certificate.expiring": "certificateExpiring",
  "domain.expiring": "domainExpiring",
  "member.added": "memberAdded",
  "member.removed": "memberRemoved",
  "member.role_updated": "memberRoleUpdated",
  "invitation.sent": "invitationSent",
  "invitation.accepted": "invitationAccepted",
  "invitation.rejected": "invitationRejected",
  "invitation.canceled": "invitationCanceled",
  "organization.updated": "organizationUpdated",
  "organization.deleted": "organizationDeleted",
  "subscription.created": "subscriptionCreated",
  "subscription.updated": "subscriptionUpdated",
  "subscription.canceled": "subscriptionCanceled",
  "payment.succeeded": "paymentSucceeded",
  "payment.failed": "paymentFailed",
} as const;

/** Event groups in the order people look for them. */
export const GROUPS = [
  "monitor",
  "incident",
  "certificate",
  "domain",
  "member",
  "invitation",
  "organization",
  "subscription",
  "payment",
] as const;

/** Readable names for webhook events and their groups; unknown ones keep their technical name. */
export function useEventLabels() {
  const t = useTranslations("webhooks.events");

  const event = useCallback(
    (name: string) => (Object.hasOwn(EVENTS, name) ? t(`names.${EVENTS[name as keyof typeof EVENTS]}`) : name),
    [t],
  );

  const group = useCallback(
    (name: string) =>
      (GROUPS as readonly string[]).includes(name) ? t(`groups.${name as (typeof GROUPS)[number]}`) : name,
    [t],
  );

  /** "All events", "All monitor events" or the event's name. */
  const pattern = useCallback(
    (value: string) => {
      if (value === "*") return t("all");
      if (value.endsWith(".*")) return t("allInGroup", { group: group(value.slice(0, -2)) });
      return event(value);
    },
    [t, event, group],
  );

  return { event, group, pattern };
}
