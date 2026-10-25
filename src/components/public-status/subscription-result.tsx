import { CircleCheckIcon, CircleXIcon } from "lucide-react";
import Link from "next/link";

/** The outcome of a confirmation or unsubscribe link. */
export function SubscriptionResult({
  ok,
  title,
  description,
  href,
  linkLabel,
}: {
  ok: boolean;
  title: string;
  description: string;
  href: string;
  linkLabel: string;
}) {
  const Icon = ok ? CircleCheckIcon : CircleXIcon;

  return (
    <div className="flex min-h-dvh items-center justify-center bg-muted/30 px-4">
      <div className="grid w-full max-w-sm gap-3 rounded-xl border bg-card p-6 text-center shadow-xs">
        <Icon className={ok ? "mx-auto size-6 text-up" : "mx-auto size-6 text-down"} aria-hidden="true" />
        <h1 className="text-lg font-semibold tracking-tight">{title}</h1>
        <p className="text-sm text-muted-foreground">{description}</p>
        <Link href={href} className="text-sm font-medium underline underline-offset-4">
          {linkLabel}
        </Link>
      </div>
    </div>
  );
}
