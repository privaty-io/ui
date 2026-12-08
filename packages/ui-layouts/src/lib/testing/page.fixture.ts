import { page, userEvent } from "vitest/browser";

// What the browser tests of this package read off a page.

export function silence(): void {
  // A warning that is expected.
}

export function part(name: string, root: ParentNode = document): HTMLElement {
  const found = root.querySelector<HTMLElement>(`[data-ui="${name}"]`);
  if (!found) throw new Error(`no part ${name}`);
  return found;
}

export function parts(name: string, root: ParentNode = document): HTMLElement[] {
  return [...root.querySelectorAll<HTMLElement>(`[data-ui="${name}"]`)];
}

/** What a test marked with `data-test`. */
export function marked(name: string, root: ParentNode = document): HTMLElement {
  const found = root.querySelector<HTMLElement>(`[data-test="${name}"]`);
  if (!found) throw new Error(`nothing marked ${name}`);
  return found;
}

export const box = (element: Element): DOMRect => element.getBoundingClientRect();

export function px(length: string): number {
  return Number(length.replace(/px$/u, ""));
}

/** What has the focus, by what a test marked it as, by its part, or by its tag. */
export function focused(): string {
  const active = document.activeElement;
  if (!(active instanceof HTMLElement) || active === document.body) return "body";
  return active.dataset.test ?? active.dataset.ui ?? active.tagName.toLowerCase();
}

/**
 * The marks and parts `Tab` stops at from the top of the page, in order, up to `count`. A
 * browser goes on from what last had the focus, so the walk starts at a mark of its own.
 */
export async function tabStops(count: number): Promise<string[]> {
  const start = document.createElement("span");
  start.tabIndex = -1;
  document.body.prepend(start);
  start.focus();
  const stops: string[] = [];
  const next = async (left: number): Promise<void> => {
    if (left === 0) return;
    await userEvent.keyboard("{Tab}");
    stops.push(focused());
    await next(left - 1);
  };
  await next(count);
  start.remove();
  return stops;
}

/** A length a token comes to where `inside` stands, measured with a probe. */
export function lengthOf(length: string, inside: Element = document.body): number {
  const probe = document.createElement("div");
  probe.style.cssText = `position:absolute;visibility:hidden;width:${length}`;
  inside.append(probe);
  const { width } = probe.getBoundingClientRect();
  probe.remove();
  return width;
}

/** A style that takes the motion out of what it is set on, for a layer that is not what is tested. */
export const still = "--ui-duration-fast: 0s; --ui-duration-normal: 0s; --ui-duration-slow: 0s";

/** The width of a phone. A test that asks for it sets the viewport back with `desk`. */
export async function phone(): Promise<void> {
  await page.viewport(390, 700);
}

/** The viewport the test browsers have by themselves. */
export async function desk(): Promise<void> {
  await page.viewport(1000, 700);
}

/** Takes the pointer off whatever the last test pressed: a tooltip there opens in the next. */
export async function pointerAway(): Promise<void> {
  const corner = document.createElement("div");
  // An id, so that the locator made for it cannot match anything a test left in the page.
  corner.id = "pointer-away";
  corner.style.cssText = "position:fixed;right:0;bottom:0;width:4px;height:4px";
  document.body.append(corner);
  await userEvent.hover(corner);
  corner.remove();
}

/**
 * Whether an element shows a focus ring. A width alone does not say so: where a recipe sets
 * the width under `focus-visible:` only, an outline with no style is computed as 3px wide.
 */
export function ringed(element: Element): boolean {
  const style = getComputedStyle(element);
  return style.outlineStyle !== "none" && px(style.outlineWidth) > 0;
}
