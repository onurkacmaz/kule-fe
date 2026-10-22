import { cookies } from "next/headers";

import { SiteFooter } from "@/components/marketing/site-footer";
import { SiteHeader } from "@/components/marketing/site-header";
import { SESSION_COOKIE } from "@/lib/config";

export default async function MarketingLayout({ children }: LayoutProps<"/">) {
  const signedIn = (await cookies()).has(SESSION_COOKIE);

  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader signedIn={signedIn} />
      <main className="flex-1">{children}</main>
      <SiteFooter />
    </div>
  );
}
