import { type NextRequest, NextResponse } from "next/server";

import { ApiError } from "@/lib/api/errors";
import { backend } from "@/lib/api/server";
import type { Envelope, Organization } from "@/lib/api/types";
import { setOrganizationCookie } from "@/lib/session-cookies";

/** Switches the organization the user works in, after checking they belong to it. */
export async function POST(request: NextRequest) {
  const body = (await request.json().catch(() => ({}))) as { organization_id?: unknown };
  const organizationId = typeof body.organization_id === "string" ? body.organization_id : "";

  if (!/^[0-9a-f-]{36}$/i.test(organizationId)) {
    return NextResponse.json({ message: "Invalid organization." }, { status: 422 });
  }

  try {
    await backend<Envelope<Organization>>(`/organizations/${organizationId}`, { organizationId });
  } catch (error) {
    const status = error instanceof ApiError ? error.status : 502;
    return NextResponse.json({ message: "You cannot access this organization." }, { status });
  }

  const response = NextResponse.json({ status: "switched" });
  setOrganizationCookie(response, organizationId);
  return response;
}
