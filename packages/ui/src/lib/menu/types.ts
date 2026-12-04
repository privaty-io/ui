import type { Snippet } from "svelte";
import type { ClassValue, HTMLAnchorAttributes, HTMLAttributes } from "svelte/elements";
import type { TriggerArgs } from "../layers/types.js";
import type { AnchorRect } from "../positioning/compute.js";
import type { IconSource, Key, Placement, Presentation } from "../types.js";

export type MenuCloseReason =
  | "trigger"
  | "escape"
  | "outside-press"
  | "focus-out"
  | "close-button"
  | "select"
  | "swipe";

export type MenuItemTone = "neutral" | "critical";

export interface MenuChangeDetail {
  reason: MenuCloseReason;
}

export interface MenuClasses {
  list?: ClassValue | null;
  back?: ClassValue | null;
}

/**
 * A list of actions that opens from a button. Its content is the item components. Every
 * attribute it does not know goes to the surface.
 */
export interface MenuProps extends Omit<
  HTMLAttributes<HTMLDivElement>,
  "title" | "class" | "children"
> {
  /** Bindable. A function binding can refuse a close. */
  open?: boolean;
  /** What to attach to without a `trigger`: an element, or a point or rectangle of the viewport. */
  anchor?: HTMLElement | AnchorRect | null;
  /**
   * Names the menu. Shown only as the heading of the sheet it is on a compact viewport.
   * Without it the menu is named by its trigger.
   */
  title?: string | Snippet;
  /** Default `bottom-start`. */
  placement?: Placement;
  /** The gap to the anchor in pixels. Default: `--ui-popup-offset`. */
  offset?: number;
  flip?: boolean;
  shift?: boolean;
  /** Default 8. */
  viewportPadding?: number;
  matchAnchorWidth?: boolean;
  presentation?: Presentation;
  closeOnEscape?: boolean;
  closeOnOutsidePress?: boolean;
  /** Default true. */
  closeOnFocusOut?: boolean;
  /** Whether activating an item closes the menu. An item can say otherwise. Default true. */
  closeOnSelect?: boolean;
  /** Keeps the items in the page while closed, hidden and inert. */
  keepMounted?: boolean;
  /** Rendered in place, with no wrapper. Spread `props` onto one button. */
  trigger?: Snippet<[TriggerArgs]>;
  /** The item components. */
  children: Snippet;
  /** Fires for a change the user caused, never for one made through `open`. */
  onopenchange?: (open: boolean, detail: MenuChangeDetail) => void;
  class?: ClassValue | null;
  classes?: MenuClasses;
  /** Bindable. The surface; `null` while it is not in the page. */
  ref?: HTMLDivElement | null;
}

export interface MenuItemClasses {
  icon?: ClassValue | null;
  label?: ClassValue | null;
  description?: ClassValue | null;
  shortcut?: ClassValue | null;
  trailing?: ClassValue | null;
}

export interface MenuCheckableClasses extends MenuItemClasses {
  indicator?: ClassValue | null;
}

/** What every kind of row takes. */
interface MenuRowOwn {
  /** Leading icon. */
  icon?: IconSource;
  /** A second, muted line. */
  description?: string | Snippet;
  /** A keyboard shortcut shown at the end of the row. A hint only: it binds no key. */
  shortcut?: string;
  /** `critical` for an action that destroys something. Default `neutral`. */
  tone?: MenuItemTone;
  /** Skipped by the keyboard, cannot be activated, stays visible. */
  disabled?: boolean;
  /** Whether activating this item closes the menu. Default: the menu's `closeOnSelect`. */
  closeOnSelect?: boolean;
  /** The text typeahead goes by, where the label is not plain text. */
  textValue?: string;
  /** Free content at the end of the row: a badge, a count. */
  trailing?: Snippet;
  /** Activation: runs for a press and for `Enter` or `Space` alike. Not for a disabled item. */
  onclick?: (event: MouseEvent) => void;
  class?: ClassValue | null;
}

type RowAttributes = Omit<HTMLAttributes<HTMLElement>, "class" | "children" | "onclick">;

/** What goes with `href`. */
export type MenuLinkAttributes = Pick<
  HTMLAnchorAttributes,
  "target" | "rel" | "download" | "hreflang" | "referrerpolicy" | "ping" | "type"
>;

/**
 * One action. With `href` it is a link. Activation is `onclick`, which runs for a press and
 * for the keyboard alike. Every attribute it does not know goes to the item.
 */
export interface MenuItemProps extends RowAttributes, MenuLinkAttributes, MenuRowOwn {
  /** The label. */
  children: Snippet;
  /** Makes the item a link. `target`, `rel` and `download` go with it. */
  href?: string;
  classes?: MenuItemClasses;
  /** Bindable. */
  ref?: HTMLElement | null;
}

/** An item that is switched on and off. */
export interface MenuCheckboxItemProps extends RowAttributes, MenuRowOwn {
  children: Snippet;
  /** Bindable. Default false. */
  checked?: boolean;
  /** Fires for a change the user caused. */
  oncheckedchange?: (checked: boolean, detail: Record<string, never>) => void;
  classes?: MenuCheckableClasses;
  ref?: HTMLElement | null;
}

export interface MenuGroupClasses {
  label?: ClassValue | null;
}

/** Items under a label of their own. */
export interface MenuGroupProps extends Omit<HTMLAttributes<HTMLDivElement>, "class" | "children"> {
  /** Visible, and names the group. Without it, give an `aria-label`. */
  label?: string | Snippet;
  children: Snippet;
  class?: ClassValue | null;
  classes?: MenuGroupClasses;
  /** Bindable. */
  ref?: HTMLDivElement | null;
}

/** A group of items of which one is chosen. */
export interface MenuRadioGroupProps<V extends Key = Key> extends MenuGroupProps {
  /** Bindable. The `value` of the item that is chosen. Default null. */
  value?: V | null;
  /** Fires for a change the user caused. */
  onvaluechange?: (value: V, detail: Record<string, never>) => void;
}

/** One choice of a `MenuRadioGroup`. */
export interface MenuRadioItemProps<V extends Key = Key> extends RowAttributes, MenuRowOwn {
  children: Snippet;
  /** What the group's value becomes when this item is chosen. */
  value: V;
  classes?: MenuCheckableClasses;
  ref?: HTMLElement | null;
}

/** A dividing line. */
export interface MenuSeparatorProps extends Omit<
  HTMLAttributes<HTMLDivElement>,
  "class" | "children"
> {
  class?: ClassValue | null;
  /** Bindable. */
  ref?: HTMLDivElement | null;
}

export interface MenuSubmenuClasses {
  icon?: ClassValue | null;
  label?: ClassValue | null;
  description?: ClassValue | null;
  chevron?: ClassValue | null;
  /** The surface of the nested menu. */
  menu?: ClassValue | null;
}

/** A row that opens a nested menu. Every attribute it does not know goes to the row. */
export interface MenuSubmenuProps extends RowAttributes {
  /** The text of the row. */
  label: string | Snippet;
  icon?: IconSource;
  description?: string | Snippet;
  disabled?: boolean;
  textValue?: string;
  /** Bindable. Default false. */
  open?: boolean;
  /** The items of the nested menu. */
  children: Snippet;
  /** Fires for a change the user caused. */
  onopenchange?: (open: boolean, detail: MenuChangeDetail) => void;
  onclick?: (event: MouseEvent) => void;
  class?: ClassValue | null;
  classes?: MenuSubmenuClasses;
  /** Bindable. The row. */
  ref?: HTMLElement | null;
}
