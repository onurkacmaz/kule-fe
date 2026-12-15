import { NextRequest } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";

import { SESSION_COOKIE } from "@/lib/config";

import { GET } from "./route";

vi.mock("@/lib/api/server", () => ({ backendUrl: () => "https://backend.example.test" }));

const id = "a0c715e8-b768-4c19-8c29-c4765f931903";
const path = `/organizations/${id}/reports/export`;
const context = { params: Promise.resolve({ id }) };

afterEach(() => vi.unstubAllGlobals());

describe("organization report export", () => {
  it("uses the organization in the link and streams only the selected report", async () => {
    const fetchReport = vi.fn().mockResolvedValue(
      new Response("monitor,uptime\nAPI,100\n", {
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": 'attachment; filename="report.csv"',
        },
      }),
    );
    vi.stubGlobal("fetch", fetchReport);

    const response = await GET(
      new NextRequest(`https://kule.watch${path}?format=csv&from=2026-12-01&other=ignored`, {
        headers: { Cookie: `${SESSION_COOKIE}=dashboard-session`, "X-Organization-Id": "another-organization" },
      }),
      context,
    );

    expect(fetchReport).toHaveBeenCalledWith(
      new URL("https://backend.example.test/api/v1/reports/overview?format=csv&from=2026-12-01"),
      {
        headers: { Authorization: "Bearer dashboard-session", "X-Organization-Id": id, Accept: "application/json" },
        cache: "no-store",
        redirect: "manual",
      },
    );
    expect(response.headers.get("Content-Disposition")).toBe('attachment; filename="report.csv"');
    expect(response.headers.get("Cache-Control")).toBe("private, no-store");
    expect(await response.text()).toContain("API,100");
  });

  it("requires a dashboard session and keeps the selected download in the login return path", async () => {
    const fetchReport = vi.fn();
    vi.stubGlobal("fetch", fetchReport);

    const response = await GET(new NextRequest(`https://kule.watch${path}?format=pdf`), context);

    const location = new URL(response.headers.get("Location")!);
    expect(location.pathname).toBe("/login");
    expect(location.searchParams.get("next")).toBe(`${path}?format=pdf`);
    expect(fetchReport).not.toHaveBeenCalled();
  });

  it("keeps the backend's tenant denial and does not forward its response body", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("private backend context", { status: 403 })));

    const response = await GET(
      new NextRequest(`https://kule.watch${path}?format=csv`, {
        headers: { Cookie: `${SESSION_COOKIE}=dashboard-session` },
      }),
      context,
    );

    expect(response.status).toBe(403);
    expect(await response.text()).toBe("");
  });
});
