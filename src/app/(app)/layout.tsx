import { headers } from "next/headers";

import { AppShell } from "@/components/app/app-shell";
import { SessionProvider } from "@/components/app/session-provider";
import { FlagsProvider } from "@/components/providers/flags-provider";
import { getFlags } from "@/lib/flags-server";
import { getSession } from "@/lib/session";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const path = (await headers()).get("x-pathname") ?? "/dashboard";
  const session = await getSession(path);
  const flags = await getFlags(session.user.id, session.organization.id);

  return (
    <SessionProvider session={session}>
      <FlagsProvider flags={flags}>
        <AppShell>{children}</AppShell>
      </FlagsProvider>
    </SessionProvider>
  );
}
