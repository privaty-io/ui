// Whether a text fits its box is measured, and measured again when the box, the text or the
// fonts change. Every Truncate in the page is served by one observer of sizes and one of text.

type Measure = () => void;

const watched = new Map<Node, Measure>();
let sizes: ResizeObserver | undefined;
let texts: MutationObserver | undefined;
// Held, and not only listened to: WebKit collects a font set that nothing refers to, and the
// listener on it with it.
let fonts: FontFaceSet | undefined;

function owner(node: Node | null): Measure | undefined {
  for (let current = node; current; current = current.parentNode) {
    const measure = watched.get(current);
    if (measure) return measure;
  }
  return undefined;
}

function start(): void {
  sizes = new ResizeObserver((entries) => {
    for (const entry of entries) watched.get(entry.target)?.();
  });
  texts = new MutationObserver((records) => {
    const due = new Set<Measure>();
    for (const record of records) {
      const measure = owner(record.target);
      if (measure) due.add(measure);
    }
    for (const measure of due) measure();
  });
  // A font that arrives changes what fits, and no box.
  fonts = document.fonts;
  fonts.addEventListener("loadingdone", () => {
    for (const measure of watched.values()) measure();
  });
}

/**
 * Calls `measure` once `node` has a size, and whenever its size or its text changes. Returns
 * what stops it.
 */
export function watchClipping(node: HTMLElement, measure: Measure): () => void {
  if (!sizes) start();
  watched.set(node, measure);
  sizes?.observe(node);
  texts?.observe(node, { characterData: true, childList: true, subtree: true });
  return () => {
    watched.delete(node);
    sizes?.unobserve(node);
    // It has no way to let go of one node. The rest are taken up again as they are measured.
    if (watched.size === 0) texts?.disconnect();
  };
}

// A computed length is in pixels: "12.5px".
function px(length: string): number {
  return Number(length.slice(0, -2));
}

// A scroll width is a whole number and a text's width is not: one pixel of difference can be
// rounding alone. The text itself is measured then.
function widerThanItsBox(node: HTMLElement): boolean {
  const range = document.createRange();
  range.selectNodeContents(node);
  const style = getComputedStyle(node);
  const edges =
    px(style.paddingLeft) +
    px(style.paddingRight) +
    px(style.borderLeftWidth) +
    px(style.borderRightWidth);
  const room = node.getBoundingClientRect().width - edges;
  return range.getBoundingClientRect().width > room + 0.05;
}

/** Whether the text of `node` is clipped: across for one line, downwards for several. */
export function isClipped(node: HTMLElement, several: boolean): boolean {
  if (several) return node.scrollHeight > node.clientHeight;
  const over = node.scrollWidth - node.clientWidth;
  return over === 1 ? widerThanItsBox(node) : over > 1;
}

const pressable = [
  "a[href]",
  "button",
  "summary",
  '[role="button"]',
  '[role="link"]',
  '[role="option"]',
  '[role="menuitem"]',
  '[role="menuitemcheckbox"]',
  '[role="menuitemradio"]',
  '[role="tab"]',
  '[role="treeitem"]',
  '[role="switch"]',
  '[role="checkbox"]',
  '[role="radio"]',
].join(",");

/**
 * The element around `node` that a press on the text belongs to, whose label the text is.
 * Something that merely can hold focus (a scroll area, a dialog, a row) is not one: it would
 * show the tooltip of every text inside it at once.
 */
export function pressableAround(node: HTMLElement): HTMLElement | null {
  return node.parentElement?.closest<HTMLElement>(pressable) ?? null;
}
