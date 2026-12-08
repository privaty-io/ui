import type { Snippet } from "svelte";
import type { ClassValue, HTMLAttributes } from "svelte/elements";

export type SidebarPageSide = "left" | "right";

/** Why the sidebar's drawer opened or closed. `select`: an entry of its navigation was followed. */
export type SidebarPageCloseReason =
  | "trigger"
  | "escape"
  | "outside-press"
  | "close-button"
  | "swipe"
  | "select";

export interface SidebarPageOpenDetail {
  reason: SidebarPageCloseReason;
}

/** Nothing yet. An argument all the same, so that a reason can be added without a break. */
export type SidebarPageCollapsedDetail = Record<string, never>;

/** The argument of the `sidebar` snippet. */
export interface SidebarArgs {
  /** The sidebar is a rail. Never in the drawer. */
  collapsed: boolean;
  /** The content is being shown in the drawer of a compact viewport. */
  inDrawer: boolean;
  /** Closes the drawer. Does nothing where the sidebar stands in the flow. */
  close: () => void;
}

export interface SidebarPageClasses {
  sidebar?: ClassValue | null;
  /** The column the `sidebar` snippet is rendered in, in the sidebar and in the drawer. */
  content?: ClassValue | null;
  /** Lands on the built-in toggle. */
  toggle?: ClassValue | null;
  bar?: ClassValue | null;
  main?: ClassValue | null;
  /** Lands on the drawer's surface. */
  drawer?: ClassValue | null;
}

/**
 * Persistent navigation beside the main area. On a compact viewport the sidebar leaves the
 * flow, and its content is shown in a drawer that a `SidebarToggle` opens. Rest props go to
 * the root.
 */
export interface SidebarPageProps extends Omit<HTMLAttributes<HTMLDivElement>, "class"> {
  /** Bindable. The sidebar is a rail. Applies on large screens only. Default `false`. */
  collapsed?: boolean;
  /** Whether the sidebar can collapse to a rail. Shows the built-in toggle. Default `true`. */
  collapsible?: boolean;
  /**
   * Bindable. The sidebar's drawer is open. Applies on a compact viewport only. A function
   * binding can refuse a change. Default `false`.
   */
  open?: boolean;
  /** Which edge the sidebar is on. The drawer opens from the same edge. Default `left`. */
  side?: SidebarPageSide;
  /** On a compact viewport, shows a bar with the toggle above the main area. Default `true`. */
  compactBar?: boolean;
  /** No main tile and no main landmark: for another scaffold placed inside. */
  bare?: boolean;
  /** The sidebar's content. */
  sidebar: Snippet<[SidebarArgs]>;
  /** Content of the compact bar after the toggle: a section name, a logo. */
  bar?: Snippet;
  /** The main content. */
  children: Snippet;
  /** Fires when the user collapsed or expanded the sidebar, never for a change of the prop. */
  oncollapsedchange?: (collapsed: boolean, detail: SidebarPageCollapsedDetail) => void;
  /** Fires when the user opened or closed the drawer, never for a change of the prop. */
  onopenchange?: (open: boolean, detail: SidebarPageOpenDetail) => void;
  class?: ClassValue | null;
  classes?: SidebarPageClasses;
  /** Bindable. */
  ref?: HTMLDivElement | null;
}
