// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NextIntlClientProvider } from "next-intl";
import { beforeEach, describe, expect, it, vi } from "vitest";

import messages from "../../../messages/en.json";
import { IncidentsView } from "./incidents-view";

const { replace, search, useIncidentsMock, listing } = vi.hoisted(() => ({
  replace: vi.fn(),
  search: { current: "" },
  useIncidentsMock: vi.fn(),
  listing: { total: 3 },
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace }),
  usePathname: () => "/incidents",
  useSearchParams: () => new URLSearchParams(search.current),
}));
vi.mock("@/lib/queries", () => ({ useIncidents: useIncidentsMock }));
vi.mock("@/components/incidents/incidents-table", () => ({ IncidentsTable: () => <div>table</div> }));

function renderView() {
  return render(
    <NextIntlClientProvider locale="en" messages={messages}>
      <IncidentsView />
    </NextIntlClientProvider>,
  );
}

describe("IncidentsView deleted monitors filter", () => {
  beforeEach(() => {
    replace.mockReset();
    search.current = "";
    listing.total = 3;
    useIncidentsMock.mockReset().mockImplementation(() => ({
      data: { data: [], meta: { total: listing.total, current_page: 1, last_page: 1, per_page: 25 } },
      isPending: false,
      isError: false,
    }));
  });

  it("leaves incidents of deleted monitors out by default", () => {
    renderView();

    expect(screen.getByRole("switch", { name: "Show incidents of deleted monitors" })).not.toBeChecked();
    expect(useIncidentsMock).toHaveBeenCalledWith(expect.objectContaining({ include_deleted: undefined }));
  });

  it("asks for them when the address says so", () => {
    search.current = "deleted=1";
    renderView();

    expect(screen.getByRole("switch", { name: "Show incidents of deleted monitors" })).toBeChecked();
    expect(useIncidentsMock).toHaveBeenCalledWith(expect.objectContaining({ include_deleted: true }));
  });

  it("puts the choice in the address and goes back to the first page", async () => {
    search.current = "status=open&page=3";
    const user = userEvent.setup();
    renderView();

    await user.click(screen.getByRole("switch", { name: "Show incidents of deleted monitors" }));

    expect(replace).toHaveBeenCalledWith("/incidents?status=open&deleted=1", { scroll: false });
  });

  it("removes it from the address when turned off", async () => {
    search.current = "deleted=1";
    const user = userEvent.setup();
    renderView();

    await user.click(screen.getByRole("switch", { name: "Show incidents of deleted monitors" }));

    expect(replace).toHaveBeenCalledWith("/incidents", { scroll: false });
  });

  it("keeps the switch on the empty page, so the history stays reachable", () => {
    listing.total = 0;
    renderView();

    expect(screen.getByText(messages.incidents.emptyTitle)).toBeInTheDocument();
    expect(screen.getByRole("switch", { name: "Show incidents of deleted monitors" })).toBeInTheDocument();
    expect(screen.queryByRole("tab", { name: "Ongoing" })).not.toBeInTheDocument();
  });
});
