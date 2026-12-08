import { SvelteSet } from "svelte/reactivity";
import { matchesPath, specificity, type NavMatch } from "./match.js";

/** What an entry of a list says of itself, for the list to compare the entries by. */
export interface NavEntry {
  readonly href: string | undefined;
  readonly match: NavMatch;
  /** What the entry was told, which takes it out of the comparison either way. */
  readonly current: boolean | undefined;
}

/**
 * The entries of one `NavList`. Of those whose `href` is the current page, the one that names
 * most of the path is current, and the list is where that is known.
 */
export class NavRoster {
  readonly #entries = new SvelteSet<NavEntry>();
  readonly #path: () => string | undefined;

  constructor(path: () => string | undefined) {
    this.#path = path;
  }

  /** Counts an entry in. What comes back takes it out again. */
  add(entry: NavEntry): () => void {
    this.#entries.add(entry);
    return () => {
      this.#entries.delete(entry);
    };
  }

  /**
   * How much of the path the most specific matching entry names: an entry that names less is
   * not current. Worked out as it is asked for, so it holds on a server too.
   */
  get best(): number {
    const path = this.#path();
    let most = 0;
    for (const entry of this.#entries) {
      if (entry.current !== undefined || entry.href === undefined) continue;
      if (matchesPath(entry.href, path, entry.match))
        most = Math.max(most, specificity(entry.href));
    }
    return most;
  }
}
