import { type NextRequest, NextResponse } from "next/server";

import { ApiError } from "@/lib/api/errors";
import { backend } from "@/lib/api/server";
import type { Envelope, User } from "@/lib/api/types";
import { setSessionCookie } from "@/lib/session-cookies";

/** Creates the account, then signs in with it. */
export async function POST(request: NextRequest) {
  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const credentials = {
    name: body.name,
    email: body.email,
    password: body.password,
    password_confirmation: body.password_confirmation,
  };

  try {
    await backend<Envelope<User>>("/auth/register", {
      method: "POST",
      token: null,
      organizationId: null,
      body: credentials,
    });

    const login = await backend<Envelope<User & { token: string }>>("/auth/login", {
      method: "POST",
      token: null,
      organizationId: null,
      body: { email: credentials.email, password: credentials.password },
    });

    const response = NextResponse.json({ status: "authenticated" }, { status: 201 });
    setSessionCookie(response, login.data.token);
    return response;
  } catch (error) {
    if (error instanceof ApiError) {
      return NextResponse.json(error.body ?? { message: error.message }, { status: error.status });
    }

    return NextResponse.json({ message: "The API is not reachable." }, { status: 502 });
  }
}
