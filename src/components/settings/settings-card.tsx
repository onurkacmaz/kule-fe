import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";

/**
 * One settings section: a titled card whose footer holds the note on the left
 * and the action on the right. `tone="destructive"` marks a danger zone.
 */
export function SettingsCard({
  title,
  description,
  action,
  footer,
  footerNote,
  tone,
  className,
  contentClassName,
  children,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  action?: React.ReactNode;
  footer?: React.ReactNode;
  footerNote?: React.ReactNode;
  tone?: "destructive";
  className?: string;
  contentClassName?: string;
  children?: React.ReactNode;
}) {
  const hasFooter = Boolean(footer || footerNote);

  return (
    <Card className={cn("gap-5", hasFooter && "pb-0", tone === "destructive" && "border-destructive/30", className)}>
      <CardHeader>
        <CardTitle className="text-base">{title}</CardTitle>
        {description ? <CardDescription className="text-pretty">{description}</CardDescription> : null}
        {action ? <CardAction>{action}</CardAction> : null}
      </CardHeader>
      {children ? <CardContent className={contentClassName}>{children}</CardContent> : null}
      {hasFooter ? (
        <CardFooter
          className={cn(
            // A rule, not a grey band: the footer sits on the card's own surface like every other cell.
            "min-h-14 flex-wrap justify-between gap-3 rounded-b-lg border-t py-3 [.border-t]:pt-3",
            tone === "destructive" && "border-destructive/20 bg-destructive/5",
          )}
        >
          <p className="text-sm text-muted-foreground">{footerNote}</p>
          {footer ? <div className="ml-auto flex flex-wrap items-center justify-end gap-2">{footer}</div> : null}
        </CardFooter>
      ) : null}
    </Card>
  );
}
