"use client";

import { ThemeProvider } from "next-themes";

import { QueryProvider } from "@/components/providers/query-provider";
import { TimeZoneCookie } from "@/components/providers/time-zone-cookie";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
      <QueryProvider>
        <TooltipProvider delayDuration={200}>
          {children}
          <TimeZoneCookie />
          <Toaster position="bottom-right" closeButton />
        </TooltipProvider>
      </QueryProvider>
    </ThemeProvider>
  );
}
