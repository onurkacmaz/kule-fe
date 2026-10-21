"use client";

import { createContext, useContext } from "react";

import { setCurrentOrganization } from "@/lib/api/client";
import type { Session } from "@/lib/session";

const SessionContext = createContext<Session | null>(null);

export function SessionProvider({ session, children }: { session: Session; children: React.ReactNode }) {
  // Every request from this tree targets the organization on screen.
  setCurrentOrganization(session.organization.id);

  return <SessionContext value={session}>{children}</SessionContext>;
}

export function useSession(): Session {
  const session = useContext(SessionContext);

  if (!session) {
    throw new Error("useSession must be used inside <SessionProvider>.");
  }

  return session;
}

/**
 * Whether the user may do what the permission covers. Owners and admins hold
 * every permission; the API enforces it either way.
 */
export function useCan() {
  const session = useSession();

  return (permission?: string) => session.isAdmin || (permission ? session.permissions.includes(permission) : false);
}
