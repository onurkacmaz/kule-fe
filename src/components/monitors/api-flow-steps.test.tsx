// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NextIntlClientProvider } from "next-intl";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";

import en from "../../../messages/en.json";
import { type ApiFlowStep, ApiFlowStepsEditor, emptyApiFlowStep } from "./api-flow-steps";

vi.stubGlobal(
  "ResizeObserver",
  class {
    observe() {}
    unobserve() {}
    disconnect() {}
  },
);

HTMLElement.prototype.hasPointerCapture = vi.fn(() => false);
HTMLElement.prototype.setPointerCapture = vi.fn();
HTMLElement.prototype.releasePointerCapture = vi.fn();
HTMLElement.prototype.scrollIntoView = vi.fn();

function renderEditor(initialValue: ApiFlowStep[], onChange = vi.fn()) {
  function Harness() {
    const [value, setValue] = useState(initialValue);

    return (
      <ApiFlowStepsEditor
        value={value}
        onChange={(next) => {
          onChange(next);
          setValue(next);
        }}
      />
    );
  }

  return render(
    <NextIntlClientProvider locale="en" messages={en}>
      <Harness />
    </NextIntlClientProvider>,
  );
}

describe("ApiFlowStepsEditor", () => {
  it("adds, reorders and removes steps", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const login = { ...emptyApiFlowStep(), name: "Login" };
    const profile = { ...emptyApiFlowStep(), name: "Get profile" };
    renderEditor([login, profile], onChange);

    await user.click(screen.getByRole("button", { name: "Add step" }));
    expect(onChange.mock.lastCall?.[0]).toHaveLength(3);

    await user.click(screen.getByRole("button", { name: "Move Get profile up" }));
    expect(onChange.mock.lastCall?.[0].map((step: ApiFlowStep) => step.name)).toEqual(["Get profile", "Login", ""]);

    await user.click(screen.getByRole("button", { name: "Remove Login" }));
    expect(onChange.mock.lastCall?.[0].map((step: ApiFlowStep) => step.name)).toEqual(["Get profile", ""]);
  });

  it("builds extraction rules and shows the variable hint", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderEditor([emptyApiFlowStep()], onChange);

    await user.click(screen.getByRole("button", { name: "Add extraction" }));
    await user.type(screen.getByRole("textbox", { name: "Variable name" }), "token");
    await user.click(screen.getByRole("combobox", { name: "Extract from" }));
    await user.click(screen.getByRole("option", { name: "JSON value" }));
    await user.type(screen.getByRole("textbox", { name: "JSON path" }), "$.token");

    expect(onChange.mock.lastCall?.[0][0].extract).toEqual([{ name: "token", from: "json", path: "$.token" }]);
    expect(screen.getByText("{{token}}")).toBeInTheDocument();
  });
});
