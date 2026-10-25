/** The signed token of an alert's acknowledgement link: the incident id and its signature. */
export const ACKNOWLEDGEMENT_TOKEN = /^[0-9a-fA-F-]{36}\.[0-9a-f]{40}$/;

export interface AcknowledgementSummary {
  title: string;
  monitor_name: string;
  cause: string | null;
  status: "open" | "resolved";
  started_at: string;
  resolved_at: string | null;
  acknowledged_at: string | null;
  acknowledged_by_name: string | null;
  acknowledgement_note: string | null;
  can_acknowledge: boolean;
}
