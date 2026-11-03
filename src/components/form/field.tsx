"use client";

import * as React from "react";

import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

interface FieldProps {
  label: React.ReactNode;
  /** Shown under the control; replaced by the error when there is one. */
  description?: React.ReactNode;
  error?: string;
  /** Extra content on the right of the label, e.g. a "Forgot password?" link. */
  labelAction?: React.ReactNode;
  /** Keeps the label for assistive technologies but takes it out of the layout. */
  hideLabel?: boolean;
  className?: string;
  children: React.ReactElement<{ id?: string; "aria-invalid"?: boolean; "aria-describedby"?: string }>;
}

/**
 * A label, a control and its description or error, wired together for
 * assistive technologies.
 */
export function Field({ label, description, error, labelAction, hideLabel, className, children }: FieldProps) {
  const id = React.useId();
  const controlId = children.props.id ?? `${id}-control`;
  const messageId = `${id}-message`;
  const message = error ?? description;

  return (
    <div className={cn("grid content-start gap-2", className)} data-invalid={error ? true : undefined}>
      <div className={hideLabel ? "sr-only" : "flex items-center justify-between gap-2"}>
        <Label htmlFor={controlId}>{label}</Label>
        {labelAction}
      </div>
      {React.cloneElement(children, {
        id: controlId,
        "aria-invalid": error ? true : undefined,
        "aria-describedby": message ? messageId : undefined,
      })}
      {message ? (
        <p id={messageId} className={cn("text-sm", error ? "text-destructive" : "text-muted-foreground")}>
          {message}
        </p>
      ) : null}
    </div>
  );
}

export function FormError({ message, className }: { message?: string | null; className?: string }) {
  if (!message) {
    return null;
  }

  return (
    <p role="alert" className={cn("rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive", className)}>
      {message}
    </p>
  );
}
