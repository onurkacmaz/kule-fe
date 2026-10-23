import Link from "next/link";

import { Brand } from "@/components/brand";
import { LocaleSwitcher, ThemeSwitcher } from "@/components/preferences";
import { FlagsProvider } from "@/components/providers/flags-provider";
import { getFlags } from "@/lib/flags-server";

export default async function AuthLayout({ children }: LayoutProps<"/">) {
  const flags = await getFlags();

  return (
    <FlagsProvider flags={flags}>
      <div className="flex min-h-dvh flex-col bg-muted/40">
        <header className="flex h-16 items-center justify-between px-4 sm:px-6">
          <Link
            href="/"
            className="flex items-center rounded-md focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
          >
            <Brand />
          </Link>
          <div className="flex items-center gap-1">
            <LocaleSwitcher />
            <ThemeSwitcher />
          </div>
        </header>
        <main className="flex flex-1 items-start justify-center px-4 pt-[min(12vh,7rem)] pb-16 sm:px-6">
          <div className="w-full max-w-sm">{children}</div>
        </main>
      </div>
    </FlagsProvider>
  );
}
