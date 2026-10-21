"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";

/**
 * Re-renders the server page every `seconds` while the tab is visible. The page
 * is cached, so the first visit after a quiet spell can get an old copy while a
 * fresh one is fetched; it is replaced once, right away (only once, so a clock
 * difference with the API cannot loop).
 */
export function AutoRefresh({ seconds, generatedAt }: { seconds: number; generatedAt: string }) {
  const router = useRouter();
  const checked = useRef(false);

  useEffect(() => {
    if (checked.current) return;

    if (Date.now() - new Date(generatedAt).getTime() > seconds * 1000) {
      const id = window.setTimeout(() => {
        checked.current = true;
        router.refresh();
      }, 1000);
      return () => window.clearTimeout(id);
    }
  }, [router, seconds, generatedAt]);

  useEffect(() => {
    const id = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        router.refresh();
      }
    }, seconds * 1000);

    return () => window.clearInterval(id);
  }, [router, seconds]);

  return null;
}
