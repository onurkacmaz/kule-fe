// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NextIntlClientProvider } from "next-intl";
import { beforeEach, describe, expect, it, vi } from "vitest";

import en from "../../../messages/en.json";
import type { Monitor } from "@/lib/api/types";
import { MonitorForm } from "./monitor-form";

const { apiMock, usageMock } = vi.hoisted(() => ({
  apiMock: vi.fn(),
  usageMock: {
    min_interval_seconds: 300,
    regions: [],
    ping_available: true,
    browser_available: true,
    available_types: [
      "http",
      "api_flow",
      "heartbeat",
      "tcp",
      "dns",
      "ping",
      "smtp",
      "udp",
      "grpc",
      "inbound",
      "browser",
    ],
    features: { heartbeat_monitors: true, multi_step_checks: true, browser_checks: true },
  },
}));

vi.mock("@/lib/api/client", () => ({ api: apiMock, imageObjectUrl: vi.fn().mockResolvedValue("blob:screenshot") }));

beforeEach(() => {
  apiMock.mockReset();
  apiMock.mockResolvedValue({ data: { id: "monitor-1" } });
  usageMock.browser_available = true;
});

vi.stubGlobal(
  "ResizeObserver",
  class {
    observe() {}
    unobserve() {}
    disconnect() {}
  },
);

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}));

vi.mock("@/components/app/session-provider", () => ({
  useSession: () => ({ organization: { id: "org-1" }, isAdmin: true }),
}));

vi.mock("@/lib/queries", () => ({
  keys: { monitors: () => ["monitors"], usage: () => ["usage"] },
  useMonitoringUsage: () => ({ data: usageMock }),
  useNotificationChannels: () => ({ data: [], isPending: false }),
  useEscalationPolicies: () => ({ data: [] }),
  useMonitors: () => ({ data: { data: [] } }),
}));

function renderForm(monitor?: Monitor) {
  const client = new QueryClient();

  return render(
    <NextIntlClientProvider locale="en" messages={en}>
      <QueryClientProvider client={client}>
        <MonitorForm monitor={monitor} />
      </QueryClientProvider>
    </NextIntlClientProvider>,
  );
}

const inboundMonitor = {
  id: "monitor-1",
  name: "Sentry alerts",
  type: "inbound",
  interval_seconds: 300,
  failure_threshold: 1,
  inbound: {
    url: "https://kule.test/api/v1/inbound/token",
    provider: "sentry",
    secret_set: true,
    allowed_ips: [],
  },
  tags: [],
  status: "up",
  is_paused: false,
} as unknown as Monitor;

describe("MonitorForm network types", () => {
  it("shows only the fields of the selected type", async () => {
    const user = userEvent.setup();
    renderForm();

    await user.click(screen.getByRole("radio", { name: /SMTP server/ }));
    expect(screen.getByText("Connection security")).toBeInTheDocument();
    expect(screen.getByText("STARTTLS")).toBeInTheDocument();
    expect(screen.queryByText("Payload (hex)")).not.toBeInTheDocument();
    expect(screen.queryByText("Service name")).not.toBeInTheDocument();

    await user.click(screen.getByRole("radio", { name: /UDP datagram/ }));
    expect(screen.getByText("Payload (hex)")).toBeInTheDocument();
    expect(screen.getByText("Expected response (hex)")).toBeInTheDocument();
    expect(screen.queryByText("Connection security")).not.toBeInTheDocument();
    expect(screen.queryByText("Service name")).not.toBeInTheDocument();

    await user.click(screen.getByRole("radio", { name: /gRPC health/ }));
    expect(screen.getByText("Service name")).toBeInTheDocument();
    expect(screen.getByText("Use TLS")).toBeInTheDocument();
    expect(screen.queryByText("Connection security")).not.toBeInTheDocument();
    expect(screen.queryByText("Payload (hex)")).not.toBeInTheDocument();
    expect(screen.queryByText("Expected response (hex)")).not.toBeInTheDocument();
  });

  it("offers the browser type only when the runner is available", async () => {
    usageMock.browser_available = false;
    const user = userEvent.setup();
    const first = renderForm();

    expect(screen.queryByRole("radio", { name: /Browser flow/ })).not.toBeInTheDocument();
    first.unmount();

    usageMock.browser_available = true;
    renderForm();

    await user.click(screen.getByRole("radio", { name: /Browser flow/ }));
    expect(screen.getByRole("button", { name: "Add step" })).toBeInTheDocument();
    expect(screen.getByLabelText("Page URL")).toBeInTheDocument();
  });

  it("sends browser steps in the backend's field names", async () => {
    const user = userEvent.setup();
    renderForm();

    await user.click(screen.getByRole("radio", { name: /Browser flow/ }));
    await user.type(screen.getByRole("textbox", { name: "Name" }), "Checkout");
    await user.type(screen.getByRole("textbox", { name: "Page URL" }), "https://shop.example.com");
    await user.click(screen.getByRole("button", { name: "Add step" }));
    await user.type(screen.getByLabelText("Selector"), "#pay");
    await user.click(screen.getByRole("button", { name: "Create monitor" }));

    await waitFor(() => expect(apiMock).toHaveBeenCalled());
    const [, options] = apiMock.mock.calls[0] as [string, { body: Record<string, unknown> }];
    expect(options.body).toMatchObject({
      type: "browser",
      interval_seconds: 300,
      browser_steps: [
        { type: "goto", url: "https://shop.example.com" },
        { type: "click", selector: "#pay" },
      ],
    });
  });

  it("sends the backend field names for SMTP settings", async () => {
    const user = userEvent.setup();
    renderForm();

    await user.click(screen.getByRole("radio", { name: /SMTP server/ }));
    await user.type(screen.getByRole("textbox", { name: "Name" }), "Mail server");
    await user.type(screen.getByRole("textbox", { name: "Host" }), "mail.example.com");
    await user.type(screen.getByRole("textbox", { name: "Port" }), "587");
    await user.click(screen.getByRole("button", { name: "Create monitor" }));

    await waitFor(() => expect(apiMock).toHaveBeenCalled());
    const [, options] = apiMock.mock.calls[0] as [string, { body: Record<string, unknown> }];
    expect(options.body).toMatchObject({
      type: "smtp",
      host: "mail.example.com",
      port: 587,
      smtp_security: "starttls",
    });
  });

  it("sends API flow steps with the expected shape", async () => {
    const user = userEvent.setup();
    renderForm();

    await user.click(screen.getByRole("radio", { name: /API flow/ }));
    await user.type(screen.getByRole("textbox", { name: "Name" }), "Login flow");
    await user.type(screen.getByRole("textbox", { name: "Step name" }), "Login");
    await user.type(screen.getByRole("textbox", { name: "Request URL" }), "https://api.example.com/login");
    await user.click(screen.getByRole("button", { name: "Create monitor" }));

    await waitFor(() => expect(apiMock).toHaveBeenCalled());
    const [, options] = apiMock.mock.calls[0] as [string, { body: Record<string, unknown> }];
    expect(options.body).toMatchObject({
      type: "api_flow",
      steps: [
        {
          name: "Login",
          method: "GET",
          url: "https://api.example.com/login",
          headers: {},
          body: null,
          expected_status: null,
          extract: [],
          assertions: [],
          follow_redirects: false,
        },
      ],
    });
  });

  it("shows validation feedback for incomplete API flow steps", async () => {
    const user = userEvent.setup();
    renderForm();

    await user.click(screen.getByRole("radio", { name: /API flow/ }));
    await user.type(screen.getByRole("textbox", { name: "Name" }), "Login flow");
    await user.click(screen.getByRole("button", { name: "Create monitor" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Check the step fields. Each step needs a name and a full public http(s) URL.",
    );
    expect(apiMock).not.toHaveBeenCalled();
  });

  it("shows the provider and secret fields of incoming alerts", async () => {
    const user = userEvent.setup();
    renderForm();

    await user.click(screen.getByRole("radio", { name: /Incoming alerts/ }));

    expect(screen.getByRole("combobox", { name: "Provider" })).toBeInTheDocument();
    expect(screen.getByLabelText("Webhook secret")).toBeInTheDocument();
    expect(screen.getByText("Allowed IP addresses")).toBeInTheDocument();
    expect(screen.queryByText("Connection security")).not.toBeInTheDocument();
  });

  it("sends the provider and secret with an incoming alerts monitor", async () => {
    const user = userEvent.setup();
    renderForm();

    await user.click(screen.getByRole("radio", { name: /Incoming alerts/ }));
    await user.type(screen.getByRole("textbox", { name: "Name" }), "Sentry alerts");
    await user.type(screen.getByLabelText("Webhook secret"), "hook-secret");
    await user.click(screen.getByRole("button", { name: "Create monitor" }));

    await waitFor(() => expect(apiMock).toHaveBeenCalled());
    const [, options] = apiMock.mock.calls[0] as [string, { body: Record<string, unknown> }];
    expect(options.body).toMatchObject({
      type: "inbound",
      inbound_provider: "generic",
      inbound_secret: "hook-secret",
      failure_threshold: 1,
      allowed_ips: [],
    });
  });

  it("does not send a saved secret back when editing", async () => {
    const user = userEvent.setup();
    renderForm(inboundMonitor);

    expect(screen.getByText("A secret is saved. Leave empty to keep it.")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Save changes" }));

    await waitFor(() => expect(apiMock).toHaveBeenCalled());
    const [, options] = apiMock.mock.calls[0] as [string, { body: Record<string, unknown> }];
    expect(options.body).not.toHaveProperty("inbound_secret");
  });
});
