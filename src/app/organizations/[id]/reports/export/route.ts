import { type NextRequest, NextResponse } from "next/server";

import { backendUrl } from "@/lib/api/server";
import { SESSION_COOKIE } from "@/lib/config";
import { isMcpId } from "@/lib/mcp-consent";
import { publicOrigin } from "@/lib/request-origin";

const filters = ["from", "to", "tag", "monitor"] as const;
const privateHeaders = { "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer" };

export async function GET(request: NextRequest, { params }: RouteContext<"/organizations/[id]/reports/export">) {
  const { id } = await params;
  if (!isMcpId(id)) return new NextResponse(null, { status: 404, headers: privateHeaders });

  const format = request.nextUrl.searchParams.get("format");
  if (format !== "csv" && format !== "pdf") {
    return new NextResponse(null, { status: 400, headers: privateHeaders });
  }

  const token = request.cookies.get(SESSION_COOKIE)?.value;
  if (!token) {
    const login = new URL("/login", publicOrigin(request));
    login.searchParams.set("next", request.nextUrl.pathname + request.nextUrl.search);
    return NextResponse.redirect(login, { headers: privateHeaders });
  }

  const target = new URL(`${backendUrl()}/api/v1/reports/overview`);
  target.searchParams.set("format", format);
  for (const field of filters) {
    const value = request.nextUrl.searchParams.get(field);
    if (value !== null) target.searchParams.set(field, value);
  }

  let upstream: Response;
  try {
    upstream = await fetch(target, {
      headers: { Authorization: `Bearer ${token}`, "X-Organization-Id": id, Accept: "application/json" },
      cache: "no-store",
      redirect: "manual",
    });
  } catch {
    return new NextResponse(null, { status: 502, headers: privateHeaders });
  }
  if (!upstream.ok) {
    if (upstream.status === 401) {
      const login = new URL("/api/auth/logout", publicOrigin(request));
      login.searchParams.set("reason", "expired");
      login.searchParams.set("next", request.nextUrl.pathname + request.nextUrl.search);
      return NextResponse.redirect(login, { headers: privateHeaders });
    }
    return new NextResponse(null, { status: upstream.status, headers: privateHeaders });
  }

  const expectedType = format === "pdf" ? "application/pdf" : "text/csv";
  if (upstream.headers.get("Content-Type")?.split(";")[0] !== expectedType) {
    return new NextResponse(null, { status: 502, headers: privateHeaders });
  }

  return new NextResponse(upstream.body, {
    headers: {
      ...privateHeaders,
      "Content-Type": expectedType,
      "Content-Disposition":
        upstream.headers.get("Content-Disposition") ?? `attachment; filename="kule-report.${format}"`,
      "X-Content-Type-Options": "nosniff",
    },
  });
}
