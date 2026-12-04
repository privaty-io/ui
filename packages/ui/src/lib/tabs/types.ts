import type { Snippet } from "svelte";
import type { ClassValue, HTMLAttributes, HTMLButtonAttributes } from "svelte/elements";
import type { IconSource, Key, Orientation, Size } from "../types.js";

/**
 * The variants of `Tabs`. A project that adds a variant to `recipes.tabs` in config adds its
 * name here, so the prop accepts it:
 *
 *   declare module "@privaty/ui" {
 *     interface TabsVariants { boxed: true }
 *   }
 */
export interface TabsVariants {
  line: true;
  pill: true;
}
export type TabsVariant = keyof TabsVariants;

/** Whether moving to a tab with the keyboard selects it, or only focuses it. */
export type TabsActivation = "automatic" | "manual";

export interface TabsClasses {
  list?: ClassValue | null;
  indicator?: ClassValue | null;
}

/** Every attribute that is not listed goes to the list, so `aria-label` names it. */
export interface TabsProps extends Omit<HTMLAttributes<HTMLDivElement>, "class" | "role"> {
  /**
   * Bindable. The `value` of the selected tab. Without one, and with one that matches no
   * enabled tab, the first enabled tab is shown; the prop is not written until a tab is picked.
   */
  value?: Key | null;
  /** `vertical` puts the list beside the panels. Default `horizontal`. */
  orientation?: Orientation;
  /** `line`: an underline on the selected tab. `pill`: the selected tab is filled. Default `line`. */
  variant?: TabsVariant;
  /**
   * `automatic`: an arrow key selects the tab it moves to. `manual`: it moves focus, and
   * `Enter` or `Space` selects. Default `automatic`.
   */
  activation?: TabsActivation;
  /** Without it the tabs take the size in effect where they are used. */
  size?: Size;
  /** Keeps every panel in the page, the inactive ones hidden. Default `false`. */
  keepMounted?: boolean;
  /** The `Tab` components. They are rendered more than once: see `Tab`. */
  children: Snippet;
  /** Only for a change the user made. */
  onvaluechange?: (value: Key, detail: Record<string, never>) => void;
  /** The root, around the list and the panels. */
  class?: ClassValue | null;
  classes?: TabsClasses;
  /** Bindable. The list. */
  ref?: HTMLDivElement | null;
}

export interface TabClasses {
  icon?: ClassValue | null;
  label?: ClassValue | null;
  panel?: ClassValue | null;
}

/**
 * One tab and its panel. `Tabs` renders its children once for each thing a tab is (the button
 * in the list, the panel after it), so a `Tab` is created more than once: nothing about it may
 * depend on being created exactly once. Every attribute that is not listed goes to the button.
 */
export interface TabProps extends Omit<
  HTMLButtonAttributes,
  "value" | "class" | "children" | "disabled" | "id" | "role" | "type"
> {
  /** What the tab is in its `Tabs`, where no two have the same. */
  value: Key;
  label: string | Snippet;
  /** A leading icon. */
  icon?: IconSource;
  /** Cannot be selected, and is skipped by the arrow keys. */
  disabled?: boolean;
  /** What the panel holds. Rendered only while the panel is in the page. */
  children: Snippet;
  /** The button. */
  class?: ClassValue | null;
  classes?: TabClasses;
  /** Bindable. The button. */
  ref?: HTMLButtonElement | null;
}
