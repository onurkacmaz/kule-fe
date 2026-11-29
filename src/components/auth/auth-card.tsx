/**
 * The head and body of a sign-in step, set straight on the page: a large title,
 * one line under it, the form, and a footer line (the way to the other step)
 * under a rule. The name is kept from when it was a card, so every step uses it.
 */
export function AuthCard({
  title,
  description,
  children,
  footer,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  children?: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <div className="grid gap-8">
      <div className="grid gap-2">
        <h1 className="text-3xl leading-tight font-semibold tracking-[-0.035em] text-balance">{title}</h1>
        {description ? (
          <p className="text-sm leading-relaxed text-pretty text-muted-foreground">{description}</p>
        ) : null}
      </div>
      {children}
      {footer ? <div className="border-t pt-6 text-sm text-muted-foreground">{footer}</div> : null}
    </div>
  );
}
