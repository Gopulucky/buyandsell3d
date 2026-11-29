"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { Info } from "lucide-react";

const GAP = 6;
const EDGE = 12;

/**
 * A small "i" button with its explanation floating beside it, so opening it moves
 * nothing on the page. The browser's own popover handles one-at-a-time, Escape and
 * clicking elsewhere; this only places it and closes it when the page scrolls.
 */
export function InfoPopover({ label, children }: { label: string; children: ReactNode }) {
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const node = panel.current;
    if (!node) return;
    // `width` matches `.info-popover`; it is needed before the note has a size of its own.
    const width = () => node.offsetWidth || Math.min(320, window.innerWidth - 2 * EDGE);
    const place = () => {
      const button = trigger.current;
      if (!button) return;
      const at = button.getBoundingClientRect();
      const left = Math.min(Math.max(EDGE, at.right - width()), window.innerWidth - width() - EDGE);
      const below = at.bottom + GAP;
      // Flip above only once the height is known and it would run off the bottom.
      const top = below + node.offsetHeight <= window.innerHeight - EDGE ? below : Math.max(EDGE, at.top - GAP - node.offsetHeight);
      node.style.left = `${left}px`;
      node.style.top = `${top}px`;
    };
    const close = (event: Event) => {
      if (node.matches(":popover-open") && !node.contains(event.target as Node)) node.hidePopover();
    };
    // Before it shows, so it never flashes in the middle of the screen; again once it has a height.
    node.addEventListener("beforetoggle", place);
    node.addEventListener("toggle", place);
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    return () => {
      node.removeEventListener("beforetoggle", place);
      node.removeEventListener("toggle", place);
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
    };
  }, []);

  return (
    <>
      <button ref={trigger} type="button" popoverTarget={id} aria-label={label} title={label} className="info-trigger">
        <Info size={15} aria-hidden="true" />
      </button>
      <div ref={panel} id={id} popover="auto" data-flow="info-popover" role="note" aria-label={label} className="info-popover">
        {children}
      </div>
    </>
  );
}
