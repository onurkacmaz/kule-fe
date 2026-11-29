import { cookies } from "next/headers";

import { Rails } from "@/components/marketing/frame";
import { SiteFooter } from "@/components/marketing/site-footer";
import { SiteHeader } from "@/components/marketing/site-header";
import { FlagsProvider } from "@/components/providers/flags-provider";
import { SESSION_COOKIE } from "@/lib/config";
import { getFlags } from "@/lib/flags-server";

export default async function MarketingLayout({ children }: LayoutProps<"/">) {
  const signedIn = (await cookies()).has(SESSION_COOKIE);
  const flags = await getFlags();

  return (
    <FlagsProvider flags={flags}>
      <div className="flex min-h-dvh flex-col">
        <SiteHeader signedIn={signedIn} />
        <Rails className="flex flex-1 flex-col *:flex-1">
          <main>{children}</main>
        </Rails>
        <SiteFooter />
      </div>
    </FlagsProvider>
  );
}
