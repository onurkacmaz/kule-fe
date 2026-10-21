// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Field } from "./field";

describe("Field", () => {
  it("labels the control and describes it with the help text", () => {
    render(
      <Field label="Name" description="Shown to your team.">
        <input />
      </Field>,
    );

    const input = screen.getByLabelText("Name");
    expect(input).toHaveAccessibleDescription("Shown to your team.");
    expect(input).not.toHaveAttribute("aria-invalid");
  });

  it("replaces the help text with the error and marks the control invalid", () => {
    render(
      <Field label="Name" description="Shown to your team." error="Enter a name.">
        <input />
      </Field>,
    );

    const input = screen.getByLabelText("Name");
    expect(input).toHaveAccessibleDescription("Enter a name.");
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(screen.queryByText("Shown to your team.")).not.toBeInTheDocument();
  });
});
