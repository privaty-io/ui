import type { Snippet } from "svelte";
import type { ClassValue, HTMLAttributes } from "svelte/elements";

export interface KbdProps extends Omit<HTMLAttributes<HTMLElement>, "class"> {
  /** One key: a letter, a name, a symbol. A combination is several `Kbd`s. */
  children: Snippet;
  /**
   * The key's name, for a key shown as a symbol or an abbreviation. It is read in place of the
   * content. `aria-label` would not be: a `<kbd>` has no role to carry a name.
   */
  label?: string;
  class?: ClassValue | null;
  ref?: HTMLElement | null;
}
