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

export function allMarked(name: string, root: ParentNode = document): HTMLElement[] {
  return [...root.querySelectorAll<HTMLElement>(`[data-test="${name}"]`)];
}
