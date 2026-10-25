import { type NextRequest, NextResponse } from "next/server";

import { publicOrigin } from "@/lib/request-origin";
import { setOrganizationCookie } from "@/lib/session-cookies";

/**
 * Links in the API's e-mails open an organization's dashboard. Remember the
 * organization and go there; the session falls back to another organization
 * when the person does not belong to this one.
 */
export async function GET(request: NextRequest, { params }: RouteContext<"/organizations/[id]/dashboard">) {
  const { id } = await params;
  const response = NextResponse.redirect(new URL("/dashboard", publicOrigin(request)));

  if (/^[0-9a-f-]{36}$/i.test(id)) {
    setOrganizationCookie(response, id);
  }

  return response;
}
