// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeAll, describe, expect, it } from "vitest";

import { SiteHeaderBar } from "./site-header-bar";

beforeAll(() => {
  // jsdom has no layout, so nothing to observe; the sheet's height stays 0 there.
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
});

function renderHeader() {
  return render(
    <>
      <SiteHeaderBar
        brand={<span>Kule</span>}
        brandMenu={{ label: "Brand assets", download: "Download logo", kit: "Brand kit" }}
        navLabel="Main"
        menus={[
          { key: "product", label: "Product", panel: <a href="/features#feature-monitoring">HTTP checks</a> },
          { key: "company", label: "Company", panel: <a href="/contact">Contact</a> },
        ]}
        links={[{ href: "/pricing", label: "Pricing" }]}
        actions={null}
        mobile={<a href="/pricing">Pricing on mobile</a>}
        openMenuLabel="Open menu"
        closeMenuLabel="Close menu"
      />
      <p>Page</p>
    </>,
  );
}

const panel = (name: string) => screen.getByRole("group", { name, hidden: true });

describe("SiteHeaderBar", () => {
  it("opens one menu at a time and keeps the others out of reach", async () => {
    const user = userEvent.setup();
    renderHeader();
    const product = screen.getByRole("button", { name: "Product" });
    const company = screen.getByRole("button", { name: "Company" });

    expect(panel("Product")).toHaveAttribute("inert");

    await user.click(product);
    expect(product).toHaveAttribute("aria-expanded", "true");
    expect(panel("Product")).not.toHaveAttribute("inert");
    expect(panel("Company")).toHaveAttribute("inert");

    await user.click(company);
    expect(product).toHaveAttribute("aria-expanded", "false");
    expect(company).toHaveAttribute("aria-expanded", "true");
    expect(panel("Product")).toHaveAttribute("inert");
    // The menu after the open one waits on its right, the one before on its left.
    expect(panel("Product")).toHaveAttribute("data-side", "before");
  });

  it("closes on Escape and gives focus back to the trigger", async () => {
    const user = userEvent.setup();
    renderHeader();
    const product = screen.getByRole("button", { name: "Product" });

    await user.click(product);
    await user.keyboard("{Escape}");

    expect(product).toHaveAttribute("aria-expanded", "false");
    expect(product).toHaveFocus();
  });

  it("closes when a link in the menu is followed or the page is clicked", async () => {
    const user = userEvent.setup();
    renderHeader();
    const product = screen.getByRole("button", { name: "Product" });

    await user.click(product);
    await user.click(screen.getByRole("link", { name: "HTTP checks" }));
    expect(product).toHaveAttribute("aria-expanded", "false");

    await user.click(product);
    await user.click(screen.getByText("Page"));
    expect(product).toHaveAttribute("aria-expanded", "false");
  });

  it("toggles the mobile menu and names the button for what it will do", async () => {
    const user = userEvent.setup();
    renderHeader();
    const toggle = screen.getByRole("button", { name: "Open menu" });
    const sheet = document.getElementById("site-menu-mobile");

    expect(sheet).toHaveAttribute("inert");
    await user.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(toggle).toHaveAccessibleName("Close menu");
    expect(sheet).not.toHaveAttribute("inert");

    await user.click(screen.getByRole("link", { name: "Pricing on mobile" }));
    expect(toggle).toHaveAttribute("aria-expanded", "false");
  });
});
