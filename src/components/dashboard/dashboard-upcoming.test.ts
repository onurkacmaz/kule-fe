import { describe, expect, it } from "vitest";

import type { ExpirationInfo, MaintenanceWindow, Monitor, OnCallSchedule } from "@/lib/api/types";

import { sparkPath } from "./dashboard-spark";
import { expiriesOf, onCallNow, upcomingWindows } from "./dashboard-upcoming";

function info(daysLeft: number | null, alertDays: number | null = 14): ExpirationInfo {
  return {
    alert_days: alertDays,
    expires_at: daysLeft === null ? null : "2027-01-01T00:00:00Z",
    days_left: daysLeft,
    checked_at: null,
    error: null,
  };
}

function monitor(id: string, certificate?: ExpirationInfo, domain?: ExpirationInfo): Monitor {
  return {
    id,
    name: `Monitor ${id}`,
    certificate: certificate ? { ...certificate, issuer: null } : undefined,
    domain: domain ? { ...domain, registrar: null } : undefined,
  } as Monitor;
}

describe("expiriesOf", () => {
  it("lists the expired first, then by days left, and drops what is far off or unchecked", () => {
    const rows = expiriesOf([
      monitor("a", info(20), info(-2)),
      monitor("b", info(5)),
      monitor("c", info(90), info(null)),
    ]);

    expect(rows.map((row) => [row.monitor.id, row.what, row.daysLeft])).toEqual([
      ["a", "domain", -2],
      ["b", "certificate", 5],
      ["a", "certificate", 20],
    ]);
  });

  it("is urgent inside the monitor's own alert window only", () => {
    const [inside, outside] = expiriesOf([monitor("a", info(10, 14)), monitor("b", info(25, 14))]);

    expect(inside.urgent).toBe(true);
    expect(outside.urgent).toBe(false);
  });

  it("never raises an alarm on the stale date of a failed check", () => {
    const [row] = expiriesOf([monitor("a", { ...info(3), error: "Could not connect" })]);

    expect(row.failed).toBe(true);
    expect(row.urgent).toBe(false);
  });

  it("follows an alert window longer than the default horizon", () => {
    expect(expiriesOf([monitor("a", info(45, 60))])).toHaveLength(1);
  });
});

describe("onCallNow", () => {
  const schedule = {
    id: "s",
    shifts: [
      { user_id: "1", user_name: "Ada", starts_at: "2026-12-09T09:00:00Z", ends_at: "2026-12-10T09:00:00Z" },
      { user_id: "2", user_name: "Lin", starts_at: "2026-12-10T09:00:00Z", ends_at: "2026-12-11T09:00:00Z" },
    ],
  } as OnCallSchedule;

  it("picks the shift running now, not the first one", () => {
    expect(onCallNow([schedule], new Date("2026-12-10T12:00:00Z"))[0].shift?.user_name).toBe("Lin");
  });

  it("has nobody between shifts", () => {
    expect(onCallNow([schedule], new Date("2026-12-12T00:00:00Z"))[0].shift).toBeNull();
  });
});

describe("upcomingWindows", () => {
  const window = (id: string, status: MaintenanceWindow["status"], startsAt: string) =>
    ({ id, status, starts_at: startsAt }) as MaintenanceWindow;

  it("puts running windows first, then the next to start, without completed ones", () => {
    const rows = upcomingWindows([
      window("later", "scheduled", "2026-12-20T00:00:00Z"),
      window("done", "completed", "2026-12-01T00:00:00Z"),
      window("soon", "scheduled", "2026-12-12T00:00:00Z"),
      window("now", "in_progress", "2026-12-10T00:00:00Z"),
    ]);

    expect(rows.map((row) => row.id)).toEqual(["now", "soon", "later"]);
  });
});

describe("sparkPath", () => {
  it("spans the full width and keeps the stroke inside the box", () => {
    const path = sparkPath([0, 10, 5], 120, 24);

    expect(path).toBe("M0.00,22.50 L60.00,1.50 L120.00,12.00");
  });

  it("draws nothing without values", () => {
    expect(sparkPath([])).toBe("");
  });
});
