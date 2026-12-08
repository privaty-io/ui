import type { PartialUiConfig } from "@privaty/ui";
import type { ListDetailPageOpenDetail } from "./types.js";

export type Opened = (open: boolean, detail: ListDetailPageOpenDetail) => void;

/** A list beside a detail in a box with a height, with no frame around it. */
export interface ListDetailPagePage {
  /** A config around the page, read once. */
  config?: PartialUiConfig;
  /** A class for the box: its height and width. */
  box?: string;
  /** A style for the box: a token of the page. */
  style?: string;
  open?: boolean;
  /** The heading of the list. `null` for none. */
  listTitle?: string | null;
  /** Gives the detail a heading, which names the order that is open. */
  titled?: boolean;
  /** The detail holds nothing the keyboard stops at. */
  plain?: boolean;
  backHref?: string;
  /** How many orders the list has. */
  entries?: number;
  /** How many lines a detail holds. */
  lines?: number;
  /** What the detail pane shows with nothing open is the page's own. */
  custom?: boolean;
  /** The binding of `open` refuses to go back. */
  refuse?: boolean;
  onopenchange?: Opened;
}
