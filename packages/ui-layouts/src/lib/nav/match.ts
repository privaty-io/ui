// Whether an address is the page being shown. No router is asked: the project says the current
// path once, and a navigation entry compares its `href` with it.

/** How an entry's `href` is compared with the current path. */
export type NavMatch = "prefix" | "exact";

function decoded(path: string): string {
  try {
    return decodeURI(path);
  } catch {
    return path;
  }
}

/**
 * The path of an address of this site, as it is compared: without its query and its fragment,
 * and without a slash at its end. `undefined` for an address that names another origin, and
 * for one that is relative to the page it stands on: neither says which page of this site it
 * is.
 */
export function pathOf(address: string): string | undefined {
  if (!address.startsWith("/") || address.startsWith("//")) return undefined;
  const path = decoded(address.replace(/[?#].*$/su, "")).replace(/\/+$/u, "");
  return path === "" ? "/" : path;
}

/**
 * Whether `href` is the current page. By `prefix` it also is where the path goes on from it at
 * the end of a segment: `/app` is current at `/app/stock`, and not at `/apple`. The root of
 * the site is current at the root alone, whichever way it is compared.
 */
export function matchesPath(
  href: string,
  currentPath: string | undefined,
  match: NavMatch = "prefix",
): boolean {
  if (currentPath === undefined) return false;
  const [own, current] = [pathOf(href), pathOf(currentPath)];
  if (own === undefined || current === undefined) return false;
  if (own === current) return true;
  return match === "prefix" && own !== "/" && current.startsWith(`${own}/`);
}

/** How much of a path an `href` names. Of the entries that match, the one that names most wins. */
export function specificity(href: string): number {
  return pathOf(href)?.length ?? 0;
}

/** Whether an `href` left on `prefix` is the site's root, which every path goes on from. */
export function isRoot(href: string): boolean {
  return pathOf(href) === "/";
}
