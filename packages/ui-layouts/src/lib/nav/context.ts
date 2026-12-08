import type { Orientation } from "@privaty/ui";
import { getContext, setContext } from "svelte";

// What navigation is told about where it stands. `Frame` says the current path, a `Header`
// that what is in it lies in a row, a `NavList` its orientation, and a `SidebarPage` whether
// its sidebar is collapsed and how the drawer it may stand in is closed.

const key = Symbol("@privaty/ui-layouts.nav");

/** What `getNavContext` gives a navigation entry a project writes itself. */
export interface NavContext {
  /** The path of the page being shown, as `Frame` or the `NavList` around it was told. */
  readonly currentPath: string | undefined;
  /** The direction of the list the entry stands in. */
  readonly orientation: Orientation;
  /** The entry stands in a sidebar that is collapsed to a rail of icons. */
  readonly collapsed: boolean;
}

/** What the components of this package hand down, which is a little more. */
export interface NavScope {
  readonly currentPath: string | undefined;
  /** What a list said. Where no list has, the place decides. */
  readonly orientation: Orientation | undefined;
  readonly inHeader: boolean;
  readonly collapsed: boolean;
  /** Closes the drawer the navigation stands in, where it stands in one. */
  readonly close: (() => void) | undefined;
}

const outside: NavScope = {
  currentPath: undefined,
  orientation: undefined,
  inHeader: false,
  collapsed: false,
  close: undefined,
};

/** The scope a component stands in. Call it while the component initializes. */
export function navScope(): NavScope {
  return getContext<NavScope | undefined>(key) ?? outside;
}

/** What a component says in the place of what the scope around it says, given that. */
export type NavScopeChange = {
  [Key in keyof NavScope]?: (around: NavScope[Key]) => NavScope[Key];
};

/**
 * Sets the scope for what a component holds: the one it stands in, with what the component
 * says in the place of that. Each entry is asked every time it is read, so it may read props.
 */
export function extendNavScope(change: NavScopeChange): NavScope {
  const around = navScope();
  const scope: NavScope = {
    get currentPath() {
      return change.currentPath ? change.currentPath(around.currentPath) : around.currentPath;
    },
    get orientation() {
      return change.orientation ? change.orientation(around.orientation) : around.orientation;
    },
    get inHeader() {
      return change.inHeader ? change.inHeader(around.inHeader) : around.inHeader;
    },
    get collapsed() {
      return change.collapsed ? change.collapsed(around.collapsed) : around.collapsed;
    },
    get close() {
      return change.close ? change.close(around.close) : around.close;
    },
  };
  setContext(key, scope);
  return scope;
}

/**
 * What a navigation entry needs to behave as a `NavItem` does: the current path, the direction
 * of its list, and whether its sidebar is collapsed. Call it while a component initializes; the
 * properties are reactive. Outside every provider there is no current path, the direction is
 * vertical and nothing is collapsed.
 */
export function getNavContext(): NavContext {
  const scope = navScope();
  return {
    get currentPath() {
      return scope.currentPath;
    },
    get orientation() {
      return scope.orientation ?? (scope.inHeader ? "horizontal" : "vertical");
    },
    get collapsed() {
      return scope.collapsed;
    },
  };
}
