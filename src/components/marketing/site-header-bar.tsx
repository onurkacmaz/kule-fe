"use client";

import { ContextMenu } from "radix-ui";
import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";

import { Chevron } from "@/components/marketing/nav-icons";
import { cn } from "@/lib/utils";

export type HeaderMenu = { key: string; label: string; panel: ReactNode };
export type HeaderLink = { href: string; label: string };

type Props = {
  brand: ReactNode;
  brandMenu: { label: string; download: string; kit: string };
  navLabel: string;
  menus: HeaderMenu[];
  links: HeaderLink[];
  actions: ReactNode;
  mobile: ReactNode;
  openMenuLabel: string;
  closeMenuLabel: string;
};

/** A pointer passing over a trigger on its way elsewhere should not open its menu. */
const OPEN_DELAY = 70;
/** Leaving the header for a moment, say to the scrollbar, should not close it. */
const CLOSE_DELAY = 180;
/** A hover opens the menu just before the click lands; that click should not close it again. */
const HOVER_CLICK_GRACE = 400;

const focusRing = "focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none";
const navItem = cn(
  "relative flex h-8 items-center gap-1 rounded-[10px] px-3 text-sm font-medium text-muted-foreground transition-colors duration-200 hover:text-foreground aria-expanded:text-foreground",
  focusRing,
);

/**
 * The marketing header's behavior. Product and Company open a sheet the width
 * of the frame, attached under the bar; moving between them slides the content
 * sideways while the sheet takes the new height. A tinted surface follows the
 * pointer along the nav. The bar's own content is drawn by SiteHeader.
 */
export function SiteHeaderBar({
  brand,
  brandMenu,
  navLabel,
  menus,
  links,
  actions,
  mobile,
  openMenuLabel,
  closeMenuLabel,
}: Props) {
  const [open, setOpen] = useState<string | null>(null);
  // The last menu shown stays drawn while the sheet closes, so it fades out with its content.
  const [shown, setShown] = useState<string | null>(null);
  const [instant, setInstant] = useState(false);
  const [height, setHeight] = useState(0);
  const [pill, setPill] = useState<{ left: number; width: number } | null>(null);
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const headerRef = useRef<HTMLElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const panels = useRef(new Map<string, HTMLDivElement>());
  const triggers = useRef(new Map<string, HTMLButtonElement>());
  const openTimer = useRef<number>(undefined);
  const closeTimer = useRef<number>(undefined);
  const hoverOpenedAt = useRef(0);

  const shownIndex = menus.findIndex((menu) => menu.key === shown);

  const pillTo = (element: HTMLElement | null | undefined) => {
    const list = listRef.current;
    if (!element || !list) return setPill(null);
    const from = list.getBoundingClientRect();
    const to = element.getBoundingClientRect();
    setPill({ left: to.left - from.left, width: to.width });
  };

  const openMenu = (key: string) => {
    window.clearTimeout(closeTimer.current);
    // From closed the sheet appears at its size; only a switch between menus animates.
    setInstant(open === null);
    setOpen(key);
    setShown(key);
    pillTo(triggers.current.get(key));
  };

  const closeMenu = () => {
    window.clearTimeout(openTimer.current);
    window.clearTimeout(closeTimer.current);
    setOpen(null);
  };

  // Drop the no-animation flag once the sheet has been drawn at its first size.
  useEffect(() => {
    if (!instant) return;
    // Two frames: the first paints the sheet at its size, the second turns transitions back on.
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => setInstant(false));
    });
    return () => cancelAnimationFrame(frame);
  }, [instant]);

  // The sheet takes the height of the menu it shows, and follows it if the text rewraps.
  useLayoutEffect(() => {
    const panel = shown ? panels.current.get(shown) : undefined;
    if (!panel) return;
    setHeight(panel.offsetHeight);
    const observer = new ResizeObserver(() => setHeight(panel.offsetHeight));
    observer.observe(panel);
    return () => observer.disconnect();
  }, [shown]);

  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 8);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

  useEffect(() => {
    if (open === null && !mobileOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (open) triggers.current.get(open)?.focus();
      setOpen(null);
      setMobileOpen(false);
    };
    const onPointer = (event: PointerEvent) => {
      if (headerRef.current?.contains(event.target as Node)) return;
      setOpen(null);
      setMobileOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, [open, mobileOpen]);

  useEffect(
    () => () => {
      window.clearTimeout(openTimer.current);
      window.clearTimeout(closeTimer.current);
    },
    [],
  );

  // Following a link inside a menu, to a page or a section of this one, puts the menu away.
  const closeOnLink = (event: MouseEvent) => {
    if ((event.target as Element).closest("a")) {
      closeMenu();
      setMobileOpen(false);
      setPill(null);
    }
  };

  return (
    <header
      ref={headerRef}
      data-scrolled={scrolled ? "" : undefined}
      data-open={open ? "" : undefined}
      className="group/header sticky top-0 z-40 px-4 sm:px-6"
      onPointerEnter={() => window.clearTimeout(closeTimer.current)}
      onPointerLeave={(event) => {
        if (event.pointerType !== "mouse") return;
        window.clearTimeout(openTimer.current);
        closeTimer.current = window.setTimeout(() => {
          setOpen(null);
          setPill(null);
        }, CLOSE_DELAY);
      }}
    >
      {/* The bar's ground: see-through while the page scrolls under it, solid once a menu hangs from it. */}
      <div
        aria-hidden="true"
        className={cn(
          "absolute inset-0 -z-10 border-b bg-background/85 backdrop-blur-md transition-colors duration-200",
          (open || mobileOpen) && "border-transparent bg-background",
        )}
      />
      <div className="relative mx-auto max-w-6xl border-x">
        <div className="flex h-16 items-center gap-6 px-5 sm:px-10">
          <ContextMenu.Root>
            <ContextMenu.Trigger asChild>{brand}</ContextMenu.Trigger>
            <ContextMenu.Portal>
              <ContextMenu.Content className="z-50 w-56 rounded-xl border bg-popover p-1.5 text-popover-foreground shadow-md">
                <ContextMenu.Label className="px-2.5 pt-1.5 pb-1 text-xs text-muted-foreground">
                  {brandMenu.label}
                </ContextMenu.Label>
                <ContextMenu.Item asChild>
                  <a
                    href="/brand/lockup-ink.svg"
                    download="kule-logo.svg"
                    className="flex rounded-lg px-2.5 py-2 text-sm outline-none data-highlighted:bg-accent"
                  >
                    {brandMenu.download}
                  </a>
                </ContextMenu.Item>
                <ContextMenu.Item asChild>
                  <Link
                    href="/brand"
                    className="flex rounded-lg px-2.5 py-2 text-sm outline-none data-highlighted:bg-accent"
                  >
                    {brandMenu.kit}
                  </Link>
                </ContextMenu.Item>
              </ContextMenu.Content>
            </ContextMenu.Portal>
          </ContextMenu.Root>

          <nav aria-label={navLabel} className="hidden flex-1 lg:block">
            <ul
              ref={listRef}
              className="relative flex items-center gap-0.5"
              onPointerLeave={() => pillTo(open ? triggers.current.get(open) : null)}
            >
              <li aria-hidden="true" className="contents">
                <span
                  className="pointer-events-none absolute inset-y-0 rounded-[10px] bg-accent transition-[left,width,opacity] duration-300 ease-[cubic-bezier(.19,1,.22,1)] motion-reduce:transition-none"
                  style={{ left: pill?.left ?? 0, width: pill?.width ?? 0, opacity: pill ? 1 : 0 }}
                />
              </li>
              {menus.map((menu) => (
                <li key={menu.key}>
                  <button
                    ref={(node) => {
                      if (node) triggers.current.set(menu.key, node);
                      else triggers.current.delete(menu.key);
                    }}
                    type="button"
                    aria-expanded={open === menu.key}
                    aria-controls={`site-menu-${menu.key}`}
                    className={cn(navItem, "group")}
                    onPointerEnter={(event) => {
                      pillTo(event.currentTarget);
                      if (event.pointerType !== "mouse") return;
                      window.clearTimeout(openTimer.current);
                      openTimer.current = window.setTimeout(
                        () => {
                          hoverOpenedAt.current = Date.now();
                          openMenu(menu.key);
                        },
                        open ? 0 : OPEN_DELAY,
                      );
                    }}
                    onClick={() => {
                      if (open !== menu.key) return openMenu(menu.key);
                      if (Date.now() - hoverOpenedAt.current > HOVER_CLICK_GRACE) closeMenu();
                    }}
                  >
                    {menu.label}
                    <Chevron className="transition-transform duration-300 ease-[cubic-bezier(.19,1,.22,1)] group-aria-expanded:rotate-180" />
                  </button>
                </li>
              ))}
              {links.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className={navItem}
                    onPointerEnter={(event) => {
                      pillTo(event.currentTarget);
                      closeMenu();
                    }}
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className="ml-auto flex items-center gap-1">
            {actions}
            <button
              type="button"
              aria-expanded={mobileOpen}
              aria-controls="site-menu-mobile"
              aria-label={mobileOpen ? closeMenuLabel : openMenuLabel}
              className={cn(
                "-mr-2 inline-flex size-10 items-center justify-center rounded-[10px] transition-colors hover:bg-accent lg:hidden",
                focusRing,
              )}
              onClick={() => setMobileOpen((value) => !value)}
            >
              <span className="relative flex h-3 w-4 items-center justify-center" aria-hidden="true">
                {[-1, 1].map((side) => (
                  <span
                    key={side}
                    className="absolute h-[1.5px] w-4 rounded-full bg-foreground transition-transform duration-300 ease-[cubic-bezier(.19,1,.22,1)] motion-reduce:transition-none"
                    style={{
                      transform: mobileOpen ? `rotate(${side * 45}deg)` : `translateY(${side * 3}px)`,
                    }}
                  />
                ))}
              </span>
            </button>
          </div>
        </div>

        {/* Crosshairs where the bar's rule meets the rails, as at every other rule of the frame. */}
        {["-left-[6px]", "-right-[6px]"].map((side) => (
          <svg
            key={side}
            viewBox="0 0 11 11"
            aria-hidden="true"
            className={cn(
              "pointer-events-none absolute -bottom-[5px] z-10 size-[11px] stroke-foreground/45 transition-opacity duration-200",
              side,
              (open || mobileOpen) && "opacity-0",
            )}
          >
            <path d="M5.5 1v9M1 5.5h9" strokeWidth="1" strokeLinecap="round" fill="none" />
          </svg>
        ))}
      </div>

      {/* The sheets span the page like the bar's own rule, and the rails run on through them. */}
      <div className="site-menu absolute inset-x-0 top-full hidden lg:block" data-open={open ? "" : undefined}>
        <div className="site-menu-pop">
          <div
            className="site-menu-surface overflow-clip bg-background px-4 sm:px-6"
            data-instant={instant ? "" : undefined}
            style={{ height }}
          >
            <div className="relative mx-auto h-full max-w-6xl border-x">
              {menus.map((menu, index) => (
                <div
                  key={menu.key}
                  ref={(node) => {
                    if (node) panels.current.set(menu.key, node);
                    else panels.current.delete(menu.key);
                  }}
                  id={`site-menu-${menu.key}`}
                  role="group"
                  aria-label={menu.label}
                  inert={open !== menu.key}
                  data-active={menu.key === shown ? "" : undefined}
                  data-side={index < shownIndex ? "before" : index > shownIndex ? "after" : undefined}
                  className="site-menu-panel absolute inset-x-0 top-0"
                  onClick={closeOnLink}
                >
                  {menu.panel}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div
        id="site-menu-mobile"
        inert={!mobileOpen}
        data-open={mobileOpen ? "" : undefined}
        className="site-menu-mobile absolute inset-x-0 top-full max-h-[calc(100dvh-4rem)] overflow-y-auto border-b bg-background px-4 sm:px-6 lg:hidden"
        onClick={closeOnLink}
      >
        <div className="mx-auto max-w-6xl border-x px-5 pb-5 sm:px-10">{mobile}</div>
      </div>
    </header>
  );
}
