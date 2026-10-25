import { type NextRequest, NextResponse } from "next/server";

import { ACKNOWLEDGEMENT_TOKEN, type AcknowledgementSummary } from "@/lib/acknowledgement";
import { ApiError } from "@/lib/api/errors";
import { backend } from "@/lib/api/server";
import type { Envelope } from "@/lib/api/types";

/** Acknowledges the incident of an alert's link; whoever has the link may, without signing in. */
export async function POST(request: NextRequest, { params }: RouteContext<"/api/incident-acknowledgements/[token]">) {
  const { token } = await params;
  const body = (await request.json().catch(() => ({}))) as { name?: unknown };

  if (!ACKNOWLEDGEMENT_TOKEN.test(token)) {
    return NextResponse.json({ message: "Invalid request." }, { status: 404 });
  }

  try {
    const result = await backend<Envelope<AcknowledgementSummary>>(`/public/incident-acknowledgements/${token}`, {
      method: "POST",
      token: null,
      organizationId: null,
      body: { name: typeof body.name === "string" ? body.name.slice(0, 100) : null },
    });

    return NextResponse.json({ data: result.data });
  } catch (error) {
    const status = error instanceof ApiError ? error.status : 502;
    return NextResponse.json({ message: error instanceof Error ? error.message : "Request failed" }, { status });
  }
}
