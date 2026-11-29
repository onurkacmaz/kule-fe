import Link from "next/link";

import { Brand } from "@/components/brand";
import { FrameSection, Rails } from "@/components/frame";
import { LocaleSwitcher, ThemeSwitcher } from "@/components/preferences";
import { FlagsProvider } from "@/components/providers/flags-provider";
import { getFlags } from "@/lib/flags-server";

/** Sign-in, sign-up and their steps, on the same framed sheet as the marketing site and the app. */
export default async function AuthLayout({ children }: LayoutProps<"/">) {
  const flags = await getFlags();

  return (
    <FlagsProvider flags={flags}>
      <Rails className="flex min-h-dvh flex-col *:flex *:flex-1 *:flex-col">
        <header className="flex h-16 items-center justify-between px-5 sm:px-10">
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
        <FrameSection className="flex flex-1 justify-center px-5 pt-[min(12vh,7rem)] pb-16 sm:px-10">
          <main className="w-full max-w-sm">{children}</main>
        </FrameSection>
      </Rails>
    </FlagsProvider>
  );
}
