import type { Orientation, Size } from "@privaty/ui";
import type { NavListVariant } from "./types.js";

export type Pressed = (event: MouseEvent) => void;
export type Closed = () => void;

/** A navigation list in a box, with the items of a back office. */
export interface NavPage {
  /** The current path, as the list is told. */
  path?: string;
  /** The current path, as something around the list says, the way a `Frame` does. */
  around?: string;
  orientation?: Orientation;
  variant?: NavListVariant;
  size?: Size;
  /** A class for the box the list stands in: its width, and a height. */
  box?: string;
  /** Stands the list in a `Header`, and in no box. */
  header?: boolean;
  /** Says that the list stands in a collapsed sidebar, as a `SidebarPage` does. */
  collapsed?: boolean;
  /** Closes the drawer the list stands in, as a `SidebarPage` hands it down. */
  onclose?: Closed;
  /** For the button at the end of the list. */
  onpress?: Pressed;
  /** Adds two groups after the items. */
  groups?: boolean;
  /** Adds a group that holds no item. */
  empty?: boolean;
  /** Gives one item a label too long for a sidebar. */
  long?: boolean;
  /** How many more items the list holds. */
  extra?: number;
  /** Whether the items have icons. Default `true`. */
  icons?: boolean;
  /** `current` of the item named Orders. */
  forced?: boolean;
  /** Says of the button at the end that it is current. */
  acting?: boolean;
  /** Disables the button at the end. */
  off?: boolean;
  /** Adds an item that goes nowhere, and one for the root of the site. */
  stray?: boolean;
  /** The name of the landmark. Default "Back office". */
  label?: string;
  /** Adds a second list with this name. An empty one has none. */
  second?: string;
}
