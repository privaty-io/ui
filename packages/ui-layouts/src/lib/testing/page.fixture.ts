import { userEvent } from "vitest/browser";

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
