import type { IncidentUpdateStatus } from "@/lib/api/types";

/** In the order an incident usually goes through them. */
export const INCIDENT_UPDATE_STATUSES: IncidentUpdateStatus[] = [
  "investigating",
  "identified",
  "monitoring",
  "resolved",
];

/** Colors of an update's status, in the app and on the public status pages. */
export const incidentUpdateTones: Record<IncidentUpdateStatus, { dot: string; text: string }> = {
  investigating: { dot: "bg-down", text: "text-down" },
  identified: { dot: "bg-paused", text: "text-paused" },
  monitoring: { dot: "bg-pending", text: "text-foreground" },
  resolved: { dot: "bg-up", text: "text-up" },
};
