import { getContext, setContext } from "svelte";

// What a `SidebarToggle` asks the `SidebarPage` it stands in. Every toggle of a page reads the
// same scope, which is what keeps them in step.

const key = Symbol("@privaty/ui-layouts.sidebar");

export interface SidebarScope {
  readonly side: "left" | "right";
  readonly collapsible: boolean;
  readonly collapsed: boolean;
  /** The drawer is open. */
  readonly open: boolean;
  /** The viewport is compact. `false` on a server and until the page has hydrated. */
  readonly compact: boolean;
  /** The id of the sidebar in the flow, and of the drawer. */
  readonly sidebarId: string;
  readonly drawerId: string;
  /** Collapses or expands the sidebar; on a compact viewport, opens or closes the drawer. */
  toggle: () => void;
  /**
   * A toggle says that it is there, and whether a compact viewport shows it. Returns what
   * takes that back.
   */
  register: (reaches: boolean) => () => void;
}

export function setSidebarScope(scope: SidebarScope): void {
  setContext(key, scope);
}

/** The page a component stands in, if it stands in one. Call it while a component initializes. */
export function sidebarScope(): SidebarScope | undefined {
  return getContext<SidebarScope | undefined>(key);
}
