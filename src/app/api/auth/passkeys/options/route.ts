import { NextResponse } from "next/server";

import { ApiError } from "@/lib/api/errors";
import { backend } from "@/lib/api/server";
import type { Envelope } from "@/lib/api/types";
import { setPasskeyCookie } from "@/lib/session-cookies";

type Options = Envelope<{ challenge_id: string; options: unknown }>;

/**
 * Options for a passkey sign-in. The challenge id stays in an httpOnly cookie,
 * so the sign-in request can only finish the challenge this browser started.
 */
export async function POST() {
  try {
    const { data } = await backend<Options>("/auth/passkeys/assertion-options", {
      method: "POST",
      token: null,
      organizationId: null,
    });

    const response = NextResponse.json({ options: data.options });
    setPasskeyCookie(response, data.challenge_id);
    return response;
  } catch (error) {
    if (error instanceof ApiError) {
      return NextResponse.json(error.body ?? { message: error.message }, { status: error.status });
    }

    return NextResponse.json({ message: "The API is not reachable." }, { status: 502 });
  }
}
