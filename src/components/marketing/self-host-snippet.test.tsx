// @vitest-environment jsdom
import { render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { SelfHostSnippet } from "./self-host-snippet";

// The copy button's own behaviour is not under test here: record the value each one would copy.
vi.mock("@/components/copy-button", () => ({
  CopyButton: ({ value }: { value: string }) => <button type="button" data-value={value} />,
}));

describe("SelfHostSnippet", () => {
  it("copies getting the stack and starting it separately, so nothing starts before .env is filled in", () => {
    const { container } = render(<SelfHostSnippet label="Install" steps={{ get: "Get it", start: "Start it" }} />);

    const copied = [...container.querySelectorAll("button")].map((button) => button.dataset.value);

    expect(copied).toEqual([
      "git clone https://github.com/onurkacmaz/kule.git\ncd kule/deploy/selfhost\ncp .env.example .env",
      "docker compose up -d",
    ]);
  });

  it("shows each step's comment above its commands but leaves it out of the copy", () => {
    const { container, getByText } = render(
      <SelfHostSnippet label="Install" steps={{ get: "Get it", start: "Start it" }} />,
    );

    expect(getByText("# Get it")).toBeTruthy();
    expect(container.innerHTML).not.toContain('data-value="# ');
  });
});
