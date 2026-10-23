import { APP_NAME } from "@/lib/config";
import { cn } from "@/lib/utils";

/** The symbol: uptime bars stacked into a tower, its top green ("up"). */
export function BrandMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className={cn("size-7 shrink-0", className)}>
      <rect width="32" height="32" rx="8" className="fill-primary" />
      <rect x="8" y="22" width="16" height="3.2" rx="1" className="fill-primary-foreground" />
      <rect x="10" y="17.5" width="12" height="3.2" rx="1" className="fill-primary-foreground" />
      <rect x="12" y="13" width="8" height="3.2" rx="1" className="fill-primary-foreground" />
      <rect x="14" y="8.5" width="4" height="3.2" rx="1" className="fill-up" />
    </svg>
  );
}

/** The name in lower case with a green full stop, as in kule.watch. */
export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={cn("font-semibold tracking-[-0.04em]", className)}>
      {APP_NAME.toLowerCase()}
      <span className="text-up">.</span>
    </span>
  );
}

export function Brand({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <BrandMark />
      <Wordmark className="text-xl" />
    </span>
  );
}
