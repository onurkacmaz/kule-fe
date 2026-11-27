// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NextIntlClientProvider } from "next-intl";
import { useState } from "react";
import { describe, expect, it } from "vitest";

import en from "../../../messages/en.json";
import type { Monitor } from "@/lib/api/types";
import { BrowserStepsEditor, browserStepsBody, initialBrowserSteps, type BrowserStepValue } from "./browser-steps";

/** The editor is controlled: the harness feeds every change back into it. */
function StatefulHarness({
  initial,
  onSteps,
}: {
  initial: BrowserStepValue[];
  onSteps?: (steps: BrowserStepValue[]) => void;
}) {
  const [steps, setSteps] = useState(initial);

  return (
    <NextIntlClientProvider locale="en" messages={en}>
      <BrowserStepsEditor
        value={steps}
        onChange={(next) => {
          setSteps(next);
          onSteps?.(next);
        }}
        errors={{}}
      />
    </NextIntlClientProvider>
  );
}

describe("BrowserStepsEditor", () => {
  it("renders the fields each step type needs", () => {
    render(
      <StatefulHarness
        initial={initialBrowserSteps({
          browser_steps: [
            { type: "goto", name: "Open", url: "https://shop.example.com" },
            { type: "click", selector: "#pay" },
            { type: "fill", selector: "#email", value: "alice@example.com" },
            { type: "press", key: "Enter" },
            { type: "wait_for_text", text: "Loading" },
            { type: "expect_text", text: "Order confirmed" },
            { type: "expect_url", url: "https://shop.example.com/done" },
          ],
        } as Monitor)}
      />,
    );

    expect(screen.getByLabelText("Page URL")).toBeInTheDocument();
    expect(screen.getByLabelText("Expected address")).toBeInTheDocument();
    expect(screen.getAllByLabelText("Selector")).toHaveLength(2);
    expect(screen.getByLabelText("Value")).toBeInTheDocument();
    expect(screen.getByLabelText("Key")).toBeInTheDocument();
    expect(screen.getByLabelText("Wait for this text")).toBeInTheDocument();
    expect(screen.getByLabelText("Expect this text")).toBeInTheDocument();
  });

  it("renders secret fill fields as password inputs that keep nothing", () => {
    const steps = initialBrowserSteps({
      browser_steps: [
        { type: "goto", url: "https://shop.example.com/login" },
        // A saved secret fill: the API never sends the value back.
        { type: "fill", name: "Password", selector: "#password", secret: true },
        { type: "fill", name: "E-mail", selector: "#email", value: "alice@example.com" },
      ],
    } as Monitor);

    render(<StatefulHarness initial={steps} />);

    const inputs = screen.getAllByLabelText("Value");
    expect(inputs[0]).toHaveProperty("type", "password");
    expect(inputs[0]).toHaveProperty("value", "");
    expect(inputs[1]).toHaveProperty("type", "text");
    expect(inputs[1]).toHaveProperty("value", "alice@example.com");

    // Write-only: nothing the saved secret could have been is ever in the state.
    expect(JSON.stringify(steps)).not.toContain("hunter");
  });

  it("sends what the API expects, and an empty secret value means keep the saved one", () => {
    const steps = initialBrowserSteps({
      browser_steps: [
        { type: "goto", name: "Open", url: "https://shop.example.com/login" },
        { type: "fill", name: "Password", selector: "#password", secret: true },
        { type: "expect_text", name: "Done", text: "Welcome" },
      ],
    } as Monitor);

    const body = browserStepsBody(steps);

    expect(body).toEqual([
      { type: "goto", name: "Open", url: "https://shop.example.com/login" },
      { type: "fill", name: "Password", selector: "#password", value: "", secret: true },
      { type: "expect_text", name: "Done", text: "Welcome" },
    ]);

    // Typing a replacement sends it; the saved one is simply overwritten.
    steps[1]!.value = "new-password";
    expect(browserStepsBody(steps)[1]).toEqual({
      type: "fill",
      name: "Password",
      selector: "#password",
      value: "new-password",
      secret: true,
    });
  });

  it("starts empty with one goto step and grows to the limit", async () => {
    const user = userEvent.setup();
    let latest: BrowserStepValue[] = [];

    render(<StatefulHarness initial={initialBrowserSteps()} onSteps={(next) => (latest = next)} />);

    expect(screen.getByLabelText("Page URL")).toBeInTheDocument();

    for (let i = 0; i < 14; i++) {
      await user.click(screen.getByRole("button", { name: "Add step" }));
    }

    expect(latest).toHaveLength(15);
    expect(screen.getByRole("button", { name: "Add step" })).toBeDisabled();
  });

  it("removes a step without touching the others", async () => {
    const user = userEvent.setup();
    let latest: BrowserStepValue[] = [];

    render(
      <StatefulHarness
        initial={initialBrowserSteps({
          browser_steps: [
            { type: "goto", url: "https://shop.example.com" },
            { type: "click", selector: "#pay" },
            { type: "expect_text", text: "Order confirmed" },
          ],
        } as Monitor)}
        onSteps={(next) => (latest = next)}
      />,
    );

    await user.click(screen.getAllByRole("button", { name: "Remove step" })[1]!);

    expect(latest.map((step) => step.type)).toEqual(["goto", "expect_text"]);
  });
});
