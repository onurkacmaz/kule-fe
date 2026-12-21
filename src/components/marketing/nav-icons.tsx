import { cn } from "@/lib/utils";

/**
 * The header menu's icons, drawn for Kule rather than taken from a pack: a
 * 1.5 stroke in the text color with round caps, and one solid green part in
 * each, like the green top bar of the mark.
 */
const ICONS = {
  http: (
    <>
      <path d="M3 10h8M8 6.5 11.5 10 8 13.5" />
      <rect x="14" y="4" width="3" height="12" rx="1.5" className="fill-up stroke-none" />
    </>
  ),
  keyword: (
    <>
      <path d="M3 5.5h14M3 14.5h9M3 10h4" />
      <rect x="9" y="8.5" width="8" height="3" rx="1.5" className="fill-up stroke-none" />
    </>
  ),
  heartbeat: (
    <>
      <path d="M2 10.5h4l2-5 3.2 9.5 2-4.5H16" />
      <circle cx="17.5" cy="10.5" r="1.6" className="fill-up stroke-none" />
    </>
  ),
  alerts: (
    <>
      <path d="M5.5 11a6.4 6.4 0 0 1 9 0M3 7.8a10 10 0 0 1 14 0" />
      <circle cx="10" cy="14.6" r="1.8" className="fill-up stroke-none" />
    </>
  ),
  incidents: (
    <>
      <path d="M5 3.5v13M5 5.5h7M5 10h6M5 14.5h5" />
      <rect x="13" y="8.5" width="4" height="3" rx="1.5" className="fill-up stroke-none" />
    </>
  ),
  statusPages: (
    <>
      <rect x="8" y="3" width="4" height="3" rx="1.5" className="fill-up stroke-none" />
      <path d="M6.5 9.5h7M5 13h10M3.5 16.5h13" />
    </>
  ),
  openSource: (
    <>
      <path d="M6 3.5v13M6 13c0-3.6 2.4-5.5 6-5.5" />
      <circle cx="14.5" cy="7.5" r="2" className="fill-up stroke-none" />
    </>
  ),
  brand: (
    <>
      <rect x="3.5" y="3.5" width="13" height="13" rx="3.5" />
      <rect x="8.5" y="6.5" width="3" height="2.4" rx="1.2" className="fill-up stroke-none" />
      <path d="M7.5 10.5h5M6.5 13.5h7" />
    </>
  ),
  contact: (
    <>
      <rect x="3" y="4.5" width="14" height="11" rx="2.5" />
      <path d="M3.5 6.5 10 11l6.5-4.5" />
      <circle cx="16" cy="5" r="2" className="fill-up stroke-none" />
    </>
  ),
  legal: (
    <>
      <path d="M6 3.5h6l3 3v10H6z" />
      <path d="M8.5 10h4M8.5 13h4" />
      <rect x="8.5" y="6" width="2.5" height="2" rx="1" className="fill-up stroke-none" />
    </>
  ),
} as const;

export type NavIconName = keyof typeof ICONS;

export function NavIcon({ name, className }: { name: NavIconName; className?: string }) {
  return (
    <svg
      viewBox="0 0 20 20"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn("size-5 shrink-0", className)}
    >
      {ICONS[name]}
    </svg>
  );
}

/** Points up and to the right: these links open a page section rather than act. */
export function ArrowUpRight({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 12 12"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn("size-3 shrink-0", className)}
    >
      <path d="M3.5 8.5l5-5M4.5 3.5h4v4" />
    </svg>
  );
}

/** Back to the page above this one. */
export function ArrowLeft({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 12 12"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn("size-3 shrink-0", className)}
    >
      <path d="M9.5 6h-7M5.5 3 2.5 6l3 3" />
    </svg>
  );
}

export function Chevron({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 12 12"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn("size-3 shrink-0", className)}
    >
      <path d="M3 4.75 6 7.75l3-3" />
    </svg>
  );
}
