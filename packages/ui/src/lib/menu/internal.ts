import type { Snippet } from "svelte";
import type { ClassValue, HTMLAttributes } from "svelte/elements";
import type { IconSource } from "../types.js";
import type { MenuLevel } from "./menu-level.svelte.js";
import type { MenuCheckableClasses, MenuItemTone, MenuLinkAttributes } from "./types.js";

// The props of the parts every kind of menu shares. Not public.

export interface MenuListProps {
  level: MenuLevel;
  /** A level that a submenu has taken the place of, in a sheet. */
  hidden?: boolean;
  labelledBy?: string;
  label?: string;
  class?: ClassValue | null;
  children: Snippet;
}

export interface MenuRowProps
  extends
    Omit<HTMLAttributes<HTMLElement>, "class" | "children" | "role" | "onclick">,
    MenuLinkAttributes {
  href?: string;
  level: MenuLevel;
  role: "menuitem" | "menuitemcheckbox" | "menuitemradio";
  label: string | Snippet;
  /** Whether the mark is shown. Undefined for a row that has none. */
  checked?: boolean;
  /** A row that opens a submenu. */
  chevron?: boolean;
  /** The id the label gets. A submenu names its list by it. */
  labelId?: string;
  icon?: IconSource;
  description?: string | Snippet;
  shortcut?: string;
  tone?: MenuItemTone;
  disabled?: boolean;
  textValue?: string;
  trailing?: Snippet;
  onclick?: (event: MouseEvent) => void;
  /** Runs after `onclick`, for a row that is not disabled: what this kind of row does. */
  onactivate: (event: MouseEvent) => void;
  class?: ClassValue | null;
  classes?: MenuCheckableClasses & { chevron?: ClassValue | null };
  ref?: HTMLElement | null;
}
