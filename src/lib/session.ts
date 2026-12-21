import "server-only";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";

import { ORGANIZATION_COOKIE } from "@/lib/config";
import { ApiError } from "@/lib/api/errors";
import { backend } from "@/lib/api/server";
import type { Envelope, Organization, Paginated, Role, User } from "@/lib/api/types";
import { isSelfHosted } from "@/lib/self-hosted";

export interface Session {
  user: User;
  organizations: Organization[];
  /** The organization on screen, with its members. */
  organization: Organization;
  /** The current user's membership role in it. */
  role: Pick<Role, "id" | "name" | "slug" | "organization_id"> | null;
  /** Permission slugs granted by that role. */
  permissions: string[];
  isOwner: boolean;
  isAdmin: boolean;
  /** A self-hosted instance: no billing, no plans to buy. */
  selfHosted?: boolean;
}

/**
 * Loads the signed-in user and the organization they work in. An invalid
 * token sends them back to the login page.
 */
export const getSession = cache(async (returnTo = "/dashboard"): Promise<Session> => {
  let user: User;
  let organizations: Organization[];

  try {
    [user, organizations] = await Promise.all([
      backend<Envelope<User>>("/user", { organizationId: null }).then((result) => result.data),
      backend<Paginated<Organization>>("/organizations?per_page=100", { organizationId: null }).then(
        (result) => result.data,
      ),
    ]);
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      redirect(`/api/auth/logout?reason=expired&next=${encodeURIComponent(returnTo)}`);
    }

    throw error;
  }

  if (organizations.length === 0) {
    redirect("/onboarding");
  }

  const remembered = (await cookies()).get(ORGANIZATION_COOKIE)?.value;
  const current = organizations.find((organization) => organization.id === remembered) ?? organizations[0];

  const [organization, roles] = await Promise.all([
    backend<Envelope<Organization>>(`/organizations/${current.id}`, { organizationId: current.id }).then(
      (result) => result.data,
    ),
    backend<Envelope<Role[]>>("/roles", { organizationId: current.id }).then((result) => result.data),
  ]);

  const membership = organization.users?.find((member) => member.id === user.id);
  const role = roles.find((candidate) => candidate.id === membership?.role_id) ?? null;
  const isOwner = organization.owner_id === user.id;
  const isAdmin = isOwner || role?.slug === "owner" || role?.slug === "admin";

  return {
    user,
    organizations,
    organization,
    role: role ? { id: role.id, name: role.name, slug: role.slug, organization_id: role.organization_id } : null,
    permissions: (role?.permissions ?? []).map((permission) => permission.slug),
    isOwner,
    isAdmin,
    selfHosted: isSelfHosted(),
  };
});
