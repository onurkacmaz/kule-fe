import type { Metadata } from "next";
import { cookies } from "next/headers";

import { Rails } from "@/components/frame";
import { SiteFooter } from "@/components/marketing/site-footer";
import { SiteHeader } from "@/components/marketing/site-header";
import { FlagsProvider } from "@/components/providers/flags-provider";
import { SESSION_COOKIE, X_HANDLE } from "@/lib/config";
import { getFlags } from "@/lib/flags-server";

// Only here, not in the root layout: a customer's status page is not Kule's to attribute on X.
// Setting twitter here drops the large card the share image would get on its own, so name it.
export const metadata: Metadata = { twitter: { card: "summary_large_image", site: X_HANDLE } };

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
