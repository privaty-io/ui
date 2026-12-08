import type { PartialUiConfig } from "@privaty/ui";
import type { SidebarToggleShowOn } from "../sidebar-toggle/types.js";
import type {
  SidebarPageCollapsedDetail,
  SidebarPageOpenDetail,
  SidebarPageSide,
} from "./types.js";

export type Opened = (open: boolean, detail: SidebarPageOpenDetail) => void;
export type Collapsed = (collapsed: boolean, detail: SidebarPageCollapsedDetail) => void;

/** A page with a sidebar in a box with a height, with no frame around it. */
export interface SidebarPagePage {
  /** A config around the page, read once. */
  config?: PartialUiConfig;
  /** A class for the box: its height and width. */
  box?: string;
  /** A style for the box: a token of the page. */
  style?: string;
  collapsed?: boolean;
  collapsible?: boolean;
  open?: boolean;
  side?: SidebarPageSide;
  compactBar?: boolean;
  bare?: boolean;
  /** How many entries the navigation has. */
  entries?: number;
  /** The path of the page being shown: `/app/2` is the third entry's. */
  path?: string;
  /** How many lines the main area holds. */
  lines?: number;
  /** The main area holds nothing the keyboard stops at. */
  plain?: boolean;
  /** A toggle of the page's own in the main area, and the viewports that show it. */
  own?: SidebarToggleShowOn;
  /** A toggle of the page's own in the sidebar, which the drawer shows as well. */
  inner?: boolean;
  /** A second one beside it, with a name of its own. */
  named?: string;
  /** The binding of `open` refuses to close. */
  refuse?: boolean;
  /** A toggle beside the page, in no `SidebarPage`. */
  stray?: boolean;
  onopenchange?: Opened;
  oncollapsedchange?: Collapsed;
}
