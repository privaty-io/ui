// Where the focus goes as a `SidebarPage` changes its arrangement with the viewport.
import { watchModality } from "@privaty/ui";
import { tick, untrack } from "svelte";
import { fallenFrom } from "../internal/fallen.svelte.js";
import { focusPane } from "../internal/focus.js";

type Place = () => HTMLElement | null | undefined;

interface Places {
  compact: () => boolean;
  root: Place;
  /** The sidebar in the flow, of a large screen. */
  inline: Place;
  /** The surface of the drawer. */
  drawer: Place;
}

const current = '[data-ui="nav-item.link"][aria-current]';
const shown = (element: Element): boolean => element.getClientRects().length > 0;

function toggleIn(root: HTMLElement | null | undefined): HTMLElement | undefined {
  const all = root?.querySelectorAll<HTMLElement>('[data-ui="sidebar-toggle"]') ?? [];
  return [...all].find((toggle) => shown(toggle));
}

/**
 * The sidebar that holds the focus is taken out of the page as the viewport changes the
 * arrangement, and the focus never waits on the body. It goes with the sidebar: from the
 * drawer to the sidebar in the flow, at the entry of the page, and from there to the toggle
 * a compact viewport shows. Call it while the component initializes.
 */
export function followSidebar(places: Places): void {
  let was = untrack(places.compact);
  const fallen = fallenFrom(places.inline);
  // The focus that is handed on shows a ring after a key, and none after a press.
  $effect(() => {
    watchModality();
  });
  // Before the page changes: afterwards nothing says where the focus was.
  $effect.pre(() => {
    const compact = places.compact();
    if (compact === was) return;
    was = compact;
    const left = untrack(compact ? places.inline : places.drawer);
    const active = document.activeElement;
    const dropped = fallen.take() && compact;
    if (!dropped && (!left || active === null || !left.contains(active))) return;
    void tick().then(() => {
      if (compact) {
        const root = places.root();
        focusPane(root, toggleIn(root));
        return;
      }
      const inline = places.inline();
      focusPane(inline, inline?.querySelector<HTMLElement>(current) ?? toggleIn(inline));
    });
  });
}
