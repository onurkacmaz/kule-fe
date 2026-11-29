import { cn } from "@/lib/utils";

/**
 * The marketing pages are drawn on one continuous frame: the header, every
 * page and the footer share the same width and side rails (this component),
 * so the whole site reads as one sheet from the top of the page to the bottom.
 */
export function Rails({ children, className, ...props }: React.ComponentProps<"div">) {
  return (
    <div className={cn("px-4 sm:px-6", className)} {...props}>
      <div className="mx-auto h-full w-full max-w-6xl border-x">{children}</div>
    </div>
  );
}

/** A band of the frame: a rule across the rails with a crosshair where it meets each one. */
export function FrameSection({
  children,
  className,
  marks = true,
  ...props
}: React.ComponentProps<"section"> & { marks?: boolean }) {
  return (
    <section className={cn("relative border-t", className)} {...props}>
      {marks ? <FrameMarks /> : null}
      {children}
    </section>
  );
}

/** The two crosshairs for a rule drawn along the top edge of the element they are in. */
export function FrameMarks() {
  return (
    <>
      {/* The rule is the element's own 1px top border and the rails sit 1px outside it: 11px marks centered on both. */}
      <Crosshair className="-top-[5px] -left-[6px]" />
      <Crosshair className="-top-[5px] -right-[6px]" />
    </>
  );
}

/** A small registration mark with round caps, centered on a rail intersection. */
function Crosshair({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 11 11"
      aria-hidden="true"
      className={cn("pointer-events-none absolute z-10 size-[11px] stroke-foreground/45", className)}
    >
      <path d="M5.5 1v9M1 5.5h9" strokeWidth="1" strokeLinecap="round" fill="none" />
    </svg>
  );
}

/** The one call to action style on the marketing pages: a solid ink pill. */
export const pillButton =
  "h-10 rounded-full bg-foreground px-5 text-background shadow-none hover:bg-foreground/80 has-[>svg]:px-5";

/** The large display heading used to open a section. */
export const displayHeading =
  "text-3xl font-semibold tracking-[-0.035em] text-balance sm:text-[2.75rem] sm:leading-[1.05]";
