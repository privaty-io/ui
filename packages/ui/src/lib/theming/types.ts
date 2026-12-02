import type { IconButtonProps } from "../icon-button/types.js";
import type { IconSource } from "../types.js";

/** A theme's name, or `"system"` to follow the operating system. */
export type ThemePreference = "system" | (string & Record<never, never>);

/** What theme switching has to know about a project's themes. */
export interface ThemeOptions {
  /** The selectable themes, in toggle order. */
  themes?: readonly string[];
  /** What `system` resolves to when the operating system asks for light. */
  systemLight?: string;
  /** The same for dark. */
  systemDark?: string;
  /** Name of the cookie. The server hook, the init script and the provider must use the same one. */
  cookie?: string;
}

export interface ThemeProviderProps extends ThemeOptions {
  /**
   * Puts the pre-paint script in the document head. Turn it off under a strict content security
   * policy and place `themeInitScript()` by hand with a nonce.
   */
  headScript?: boolean;
}

export interface ThemeToggleProps extends Omit<IconButtonProps, "icon" | "label"> {
  /** The accessible name. Default `labels.themeToggle.label`. */
  label?: string;
  /**
   * An icon per preference, by the preference's name. Needed for a project's own themes; an entry
   * for `system`, `light` or `dark` replaces the one from config.
   */
  icons?: Record<string, IconSource>;
}
