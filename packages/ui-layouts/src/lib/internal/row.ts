// What a bar asks of its own row: whether its parts stand on one line, and when that may have
// changed. A container query cannot say: what a row needs follows its content.

function shown(row: HTMLElement): HTMLElement[] {
  return [...row.children].filter(
    (item): item is HTMLElement => item instanceof HTMLElement && item.getClientRects().length > 0,
  );
}

/**
 * Whether `item` stands under `above`, on a line of its own. Two things that share a line
 * overlap in height, however they are aligned on it.
 */
export function standsUnder(item: HTMLElement, above: HTMLElement): boolean {
  return item.getBoundingClientRect().top >= above.getBoundingClientRect().bottom - 0.5;
}

/** Whether everything a wrapping row shows is on its first line. */
export function onOneLine(row: HTMLElement): boolean {
  const items = shown(row);
  const first = items.at(0);
  return first === undefined || items.every((item) => !standsUnder(item, first));
}

// Held, and not only listened to: WebKit collects a font set that nothing refers to.
let fonts: FontFaceSet | undefined;

/**
 * Calls `measure` now, and whenever the row or one of the parts in it changes width, a part
 * comes or goes, or a font arrives. Measuring may change the sizes it listens for, which a
 * browser calls a loop when it happens while a size is reported: nothing is observed while it
 * measures, and everything again a frame later. Returns what ends it.
 */
export function watchRow(row: HTMLElement, measure: () => void): () => void {
  let seen = "";
  let frame = 0;
  // Widths alone: a height changes with every form the row tries on.
  const widths = (): string =>
    [row, ...shown(row)].map((item) => String(item.offsetWidth)).join(" ");
  const sizes = new ResizeObserver(() => {
    if (widths() !== seen) again();
  });
  const observe = (): void => {
    sizes.observe(row);
    for (const item of row.children) sizes.observe(item);
  };
  function again(): void {
    sizes.disconnect();
    measure();
    seen = widths();
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(observe);
  }
  const parts = new MutationObserver(again);
  parts.observe(row, { childList: true });
  fonts = document.fonts;
  fonts.addEventListener("loadingdone", again);
  again();
  return () => {
    cancelAnimationFrame(frame);
    sizes.disconnect();
    parts.disconnect();
    fonts?.removeEventListener("loadingdone", again);
  };
}
