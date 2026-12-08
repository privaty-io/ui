import type { QueryUrlBinding } from "../state/types.js";

export interface QueryParamOptions {
  /**
   * Whether a change replaces the current history entry or adds one. `"replace"` keeps typing
   * in a search from filling the history; `"push"` makes every change a step the back button
   * undoes. Default `"replace"`.
   */
  history?: "replace" | "push";
}

/** What is read of an address. SvelteKit's own has search parameters that cannot be written. */
export interface Place {
  href: string;
  pathname: string;
  searchParams: { get: (name: string) => string | null };
}

/** What the binding needs of a router: where the page is, and a way to go somewhere. */
export interface Router {
  url: () => Place;
  go: (url: URL, replace: boolean) => Promise<unknown>;
}

// Where the page is going, while a navigation is on its way. A second view that writes in that
// moment builds on it: built on the page's address, it would take the first view's parameter
// out again. Written in a browser alone, after something the user did.
let underway: URL | undefined;

function from(here: Place): string {
  return underway?.pathname === here.pathname ? underway.href : here.href;
}

const settled = (): undefined => undefined;

/** One search parameter of the page's address as the place a query state keeps its view. */
export function paramBinding(
  name: string,
  options: QueryParamOptions,
  router: Router,
): QueryUrlBinding {
  return {
    read: () => router.url().searchParams.get(name),
    write: (text, asked) => {
      const next = new URL(from(router.url()));
      if (text === "") next.searchParams.delete(name);
      else next.searchParams.set(name, text);
      underway = next;
      const replace = asked?.replace === true || options.history !== "push";
      // A navigation that a newer one overtakes rejects, and so does one the user left for
      // another page. Neither is a failure of the view.
      void router
        .go(next, replace)
        .catch(settled)
        .finally(() => {
          if (underway === next) underway = undefined;
        });
    },
  };
}
