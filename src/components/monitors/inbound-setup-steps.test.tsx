// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { describe, expect, it } from "vitest";

import en from "../../../messages/en.json";
import { InboundSetupSteps } from "./inbound-setup-steps";

function renderSteps(provider: string) {
  return render(
    <NextIntlClientProvider locale="en" messages={en}>
      <InboundSetupSteps provider={provider} />
    </NextIntlClientProvider>,
  );
}

describe("InboundSetupSteps", () => {
  it("swaps the setup steps when the provider changes", () => {
    const first = renderSteps("sentry");

    expect(screen.getByText(/Internal Integrations/)).toBeInTheDocument();
    expect(screen.getAllByRole("listitem")).toHaveLength(3);

    first.unmount();
    renderSteps("grafana");

    expect(screen.queryByText(/Internal Integrations/)).not.toBeInTheDocument();
    expect(screen.getByText(/Notification configuration/)).toBeInTheDocument();
  });

  it("shows the steps of each provider", () => {
    renderSteps("datadog");
    expect(screen.getByText(/@webhook-/)).toBeInTheDocument();
  });

  it("falls back to the generic steps for an unknown provider", () => {
    renderSteps("something-else");
    expect(screen.getByText(/JSON POST request/)).toBeInTheDocument();
  });
});
