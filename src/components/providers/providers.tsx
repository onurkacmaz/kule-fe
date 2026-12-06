"use client";

import { ThemeProvider } from "next-themes";

import { ConfirmIdentityProvider } from "@/components/auth/confirm-identity-dialog";
import { QueryProvider } from "@/components/providers/query-provider";
import { TimeZoneCookie } from "@/components/providers/time-zone-cookie";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";

// The theme script runs from the server HTML. When React renders the root again
// on the client (a not-found page in development), it warns about any
// executable <script>; a data block keeps it quiet and the attribute
// difference is expected.
const themeScriptProps = {
  type: typeof window === "undefined" ? "text/javascript" : "application/json",
  suppressHydrationWarning: true,
};

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
      scriptProps={themeScriptProps}
    >
      <QueryProvider>
        <TooltipProvider delayDuration={200}>
          <ConfirmIdentityProvider>
            {children}
            <TimeZoneCookie />
            <Toaster position="bottom-right" closeButton />
          </ConfirmIdentityProvider>
        </TooltipProvider>
      </QueryProvider>
    </ThemeProvider>
  );
}
