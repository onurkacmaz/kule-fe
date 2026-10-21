import { ApiError, messageOf } from "@/lib/api/errors";

/** Remembers the organization to work in (validated by the BFF). */
export async function switchOrganization(organizationId: string): Promise<void> {
  const response = await fetch("/api/session/organization", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ organization_id: organizationId }),
  });

  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as unknown;
    throw new ApiError(response.status, messageOf(body, response.statusText), body);
  }
}

export async function logout(allDevices = false): Promise<void> {
  await fetch("/api/auth/logout", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ all_devices: allDevices }),
  });
}
