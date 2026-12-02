import { getContext, setContext } from "svelte";
import type { IconSource } from "../types.js";

// How a ThemeToggle reaches the icon it hands to its IconButton, which takes a component and
// passes it nothing but a class.

export interface ThemeToggleContext {
  /** Every preference that has an icon, in display order, with its icon and its name. */
  readonly entries: readonly { preference: string; icon: IconSource; label: string }[];
  /** The id the button's `aria-describedby` points at. */
  readonly descriptionId: string;
  /** The preference on the root element. Undefined until the component has mounted. */
  readonly current: string | undefined;
}

const key = Symbol("privaty-ui.theme-toggle");

export function setThemeToggleContext(context: ThemeToggleContext): void {
  setContext(key, context);
}

export function getThemeToggleContext(): ThemeToggleContext | undefined {
  return getContext<ThemeToggleContext | undefined>(key);
}
