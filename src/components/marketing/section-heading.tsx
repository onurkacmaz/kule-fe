import { cn } from "@/lib/utils";

export function SectionHeading({
  id,
  eyebrow,
  title,
  description,
  align = "center",
  className,
}: {
  id?: string;
  eyebrow?: string;
  title: string;
  description?: string;
  align?: "center" | "start";
  className?: string;
}) {
  return (
    <div className={cn("grid max-w-2xl gap-3", align === "center" && "mx-auto text-center", className)}>
      {eyebrow ? <p className="text-sm font-medium text-up">{eyebrow}</p> : null}
      <h2 id={id} className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
        {title}
      </h2>
      {description ? <p className="text-base text-pretty text-muted-foreground sm:text-lg">{description}</p> : null}
    </div>
  );
}
