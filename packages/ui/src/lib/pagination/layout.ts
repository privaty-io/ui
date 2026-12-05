import { overflowsAlong } from "../collection/indicator.js";

// Which form of a pagination its own width has room for: every page number, or the compact
// one of previous, a text and next. No style can tell: what every slot needs depends on how
// many there are and how wide their numbers are, and the condition of a container query
// takes no custom property. So it is measured, by trying each form on.

export interface PagingLayout {
  /** There is no room for the page numbers. */
  compact: boolean;
  /** Nor, in the compact form, for the first and last controls. */
  trimmed: boolean;
}

function wear(root: HTMLElement, layout: PagingLayout): void {
  root.dataset.layout = layout.compact ? "compact" : "full";
  if (layout.trimmed) root.dataset.trimmed = "";
  else delete root.dataset.trimmed;
}

function fits(list: HTMLElement, slots: readonly string[]): boolean {
  const items = [...list.children].filter(
    (item): item is HTMLElement =>
      item instanceof HTMLElement && slots.includes(item.dataset.slot ?? ""),
  );
  return !overflowsAlong(list, items);
}

/** Tries the forms on, widest first, and leaves the root wearing the first that fits. */
export function fitLayout(root: HTMLElement, list: HTMLElement): PagingLayout {
  const full = { compact: false, trimmed: false };
  wear(root, full);
  if (fits(list, ["end", "step", "page", "gap"])) return full;
  const compact = { compact: true, trimmed: false };
  wear(root, compact);
  if (fits(list, ["end", "step", "status"])) return compact;
  const trimmed = { compact: true, trimmed: true };
  wear(root, trimmed);
  return trimmed;
}

// Held, and not only listened to: WebKit collects a font set that nothing refers to.
let fonts: FontFaceSet | undefined;

/**
 * Calls `measure` when the width of `root` changes, and when a font arrives. Measuring may
 * change the height of the root, which a browser calls a loop when it happens while a size is
 * reported: the root is not observed while it is measured, and observed again a frame later.
 */
export function watchWidth(root: HTMLElement, measure: () => void): () => void {
  let width = -1;
  let frame = 0;
  const sizes = new ResizeObserver(() => {
    const now = root.clientWidth;
    if (now === width) return;
    width = now;
    sizes.unobserve(root);
    measure();
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      sizes.observe(root);
    });
  });
  sizes.observe(root);
  fonts = document.fonts;
  fonts.addEventListener("loadingdone", measure);
  return () => {
    cancelAnimationFrame(frame);
    sizes.disconnect();
    fonts?.removeEventListener("loadingdone", measure);
  };
}
