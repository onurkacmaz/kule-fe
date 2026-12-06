import { type NextRequest, NextResponse } from "next/server";

import { ApiError } from "@/lib/api/errors";
import { backend } from "@/lib/api/server";
import { LINK_COOKIE } from "@/lib/config";
import { clearLinkCookie } from "@/lib/session-cookies";

/** E-mails a code to the existing account, to prove it while linking. */
export async function POST(request: NextRequest) {
  const ticket = request.cookies.get(LINK_COOKIE)?.value;
  if (!ticket) {
    return NextResponse.json({ message: "link_expired" }, { status: 419 });
  }

  try {
    await backend("/auth/oauth/link/email-code", {
      method: "POST",
      token: null,
      organizationId: null,
      body: { ticket },
    });

    return NextResponse.json({ status: "sent" }, { status: 202 });
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      const response = NextResponse.json({ message: "link_expired" }, { status: 419 });
      clearLinkCookie(response);
      return response;
    }

    return error instanceof ApiError
      ? NextResponse.json(error.body ?? { message: error.message }, { status: error.status })
      : NextResponse.json({ message: "The API is not reachable." }, { status: 502 });
  }
}
