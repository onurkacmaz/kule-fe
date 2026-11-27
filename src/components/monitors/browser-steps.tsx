"use client";

import { ArrowDownIcon, ArrowUpIcon, PlusIcon, Trash2Icon } from "lucide-react";
import { useTranslations } from "next-intl";

import { Field } from "@/components/form/field";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { BrowserStepInput, BrowserStepType, Monitor } from "@/lib/api/types";

/** The whole vocabulary of a browser check; there is no step for custom code. */
export const BROWSER_STEP_TYPES: BrowserStepType[] = [
  "goto",
  "click",
  "fill",
  "press",
  "wait_for_text",
  "expect_text",
  "expect_url",
];

export const MAX_BROWSER_STEPS = 15;

/** A step while it is being edited: every field exists, empty or not. */
export interface BrowserStepValue {
  type: BrowserStepType;
  name: string;
  url: string;
  selector: string;
  value: string;
  key: string;
  text: string;
  secret: boolean;
  /**
   * A secret fill whose value is already stored (the API never sends values
   * back): leaving it empty keeps the saved one. Client-side bookkeeping only.
   */
  savedSecret: boolean;
}

/** The steps of a monitor as the form works with them. */
export function initialBrowserSteps(monitor?: Monitor): BrowserStepValue[] {
  const steps = (monitor?.browser_steps ?? []).map((step) => ({
    type: step.type,
    name: step.name ?? "",
    url: step.url ?? "",
    selector: step.selector ?? "",
    // Write-only: a saved secret value never arrives, so it never starts filled.
    value: step.secret ? "" : (step.value ?? ""),
    key: step.key ?? "",
    text: step.text ?? "",
    secret: step.secret === true,
    // The API only marks a fill secret when a value is actually stored.
    savedSecret: step.secret === true,
  }));

  // A check has to start somewhere: an empty flow begins with one goto.
  return steps.length > 0
    ? steps
    : [
        {
          type: "goto",
          name: "",
          url: "",
          selector: "",
          value: "",
          key: "",
          text: "",
          secret: false,
          savedSecret: false,
        },
      ];
}

/** The steps as the API expects them: only the fields the type uses. */
export function browserStepsBody(steps: BrowserStepValue[]): BrowserStepInput[] {
  return steps.map((step) => {
    const out: BrowserStepInput = { type: step.type };

    if (step.name.trim() !== "") out.name = step.name.trim();
    if (step.type === "goto" || step.type === "expect_url") out.url = step.url.trim();
    if (step.type === "click" || step.type === "fill") out.selector = step.selector.trim();
    if (step.type === "press") {
      out.key = step.key.trim();

      if (step.selector.trim() !== "") out.selector = step.selector.trim();
    }
    if (step.type === "fill") {
      // An empty secret value means "keep the saved one" on updates.
      out.value = step.value;
      out.secret = step.secret;
    }
    if (step.type === "wait_for_text" || step.type === "expect_text") out.text = step.text;

    return out;
  });
}

function emptyStep(type: BrowserStepType): BrowserStepValue {
  return { type, name: "", url: "", selector: "", value: "", key: "", text: "", secret: false, savedSecret: false };
}

/**
 * The declarative steps a browser monitor walks, in order. Secret fill values
 * are password inputs and never carry what was saved.
 */
export function BrowserStepsEditor({
  value,
  onChange,
  errors,
}: {
  value: BrowserStepValue[];
  onChange: (steps: BrowserStepValue[]) => void;
  /** Server errors keyed by their path, e.g. "browser_steps.0.url". */
  errors: Record<string, string>;
}) {
  const t = useTranslations("monitors.form.steps");

  const update = (index: number, patch: Partial<BrowserStepValue>) =>
    onChange(value.map((step, i) => (i === index ? { ...step, ...patch } : step)));

  const move = (index: number, direction: -1 | 1) => {
    const target = index + direction;

    if (target < 0 || target >= value.length) return;
    const steps = [...value];
    [steps[index], steps[target]] = [steps[target]!, steps[index]!];
    onChange(steps);
  };

  return (
    <div className="grid gap-4">
      <p className="text-sm text-muted-foreground">{t("help")}</p>

      {value.map((step, index) => {
        const error = (field: string) => errors[`browser_steps.${index}.${field}`];

        return (
          <div key={index} className="grid gap-3 rounded-lg border p-4">
            <div className="grid gap-2 sm:grid-cols-[10rem_minmax(0,1fr)_auto]">
              <div className="grid gap-1">
                <span className="text-sm font-medium">{t("step", { number: index + 1 })}</span>
                <Select value={step.type} onValueChange={(type) => update(index, { type: type as BrowserStepType })}>
                  <SelectTrigger className="w-full" aria-label={t("type")}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {BROWSER_STEP_TYPES.map((type) => (
                      <SelectItem key={type} value={type}>
                        {t(`types.${type}`)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Field label={t("name")} error={error("name")}>
                <Input
                  placeholder={t("namePlaceholder")}
                  value={step.name}
                  onChange={(event) => update(index, { name: event.target.value })}
                />
              </Field>
              <div className="flex items-end gap-1 pb-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={t("moveUp")}
                  disabled={index === 0}
                  onClick={() => move(index, -1)}
                >
                  <ArrowUpIcon />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={t("moveDown")}
                  disabled={index === value.length - 1}
                  onClick={() => move(index, 1)}
                >
                  <ArrowDownIcon />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={t("remove")}
                  onClick={() => onChange(value.filter((_, i) => i !== index))}
                >
                  <Trash2Icon />
                </Button>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              {step.type === "goto" || step.type === "expect_url" ? (
                <Field
                  label={step.type === "goto" ? t("url") : t("expectedUrl")}
                  error={error("url")}
                  className="sm:col-span-2"
                >
                  <Input
                    type="url"
                    inputMode="url"
                    placeholder="https://shop.example.com"
                    className="font-mono text-sm"
                    value={step.url}
                    onChange={(event) => update(index, { url: event.target.value })}
                  />
                </Field>
              ) : null}

              {step.type === "click" || step.type === "fill" ? (
                <Field label={t("selector")} error={error("selector")}>
                  <Input
                    placeholder="#pay"
                    className="font-mono text-sm"
                    value={step.selector}
                    onChange={(event) => update(index, { selector: event.target.value })}
                  />
                </Field>
              ) : null}

              {step.type === "fill" ? (
                <>
                  <Field label={t("value")} error={error("value")}>
                    <Input
                      type={step.secret ? "password" : "text"}
                      autoComplete="new-password"
                      placeholder={step.secret ? t("secretKept") : t("valuePlaceholder")}
                      value={step.value}
                      onChange={(event) => update(index, { value: event.target.value })}
                    />
                  </Field>
                  <label className="flex items-center gap-3 sm:col-span-2">
                    <Checkbox
                      checked={step.secret}
                      onCheckedChange={(checked) => update(index, { secret: checked === true })}
                    />
                    <span className="text-sm">{t("secret")}</span>
                  </label>
                </>
              ) : null}

              {step.type === "press" ? (
                <Field label={t("key")} error={error("key")}>
                  <Input
                    placeholder="Enter"
                    className="font-mono text-sm"
                    value={step.key}
                    onChange={(event) => update(index, { key: event.target.value })}
                  />
                </Field>
              ) : null}

              {step.type === "wait_for_text" || step.type === "expect_text" ? (
                <Field
                  label={step.type === "wait_for_text" ? t("waitFor") : t("expectText")}
                  error={error("text")}
                  className="sm:col-span-2"
                >
                  <Input
                    placeholder="Order confirmed"
                    value={step.text}
                    onChange={(event) => update(index, { text: event.target.value })}
                  />
                </Field>
              ) : null}
            </div>
          </div>
        );
      })}

      <Button
        type="button"
        variant="outline"
        className="w-fit"
        disabled={value.length >= MAX_BROWSER_STEPS}
        onClick={() => onChange([...value, emptyStep("click")])}
      >
        <PlusIcon />
        {t("add")}
      </Button>
      {value.length >= MAX_BROWSER_STEPS ? <p className="text-sm text-muted-foreground">{t("limitReached")}</p> : null}
    </div>
  );
}
