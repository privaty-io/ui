import { BROWSER, DEV } from "esm-env";
import { MediaQuery } from "svelte/reactivity";
import type { ThemeOptions, ThemePreference } from "./types.js";

/** The cookie every part of theme switching agrees on unless told otherwise. */
export const defaultThemeCookie = "theme-preference";

export const defaultThemes: readonly string[] = ["light", "dark"];

export function withThemeDefaults(options: ThemeOptions = {}): Required<ThemeOptions> {
  return {
    themes: options.themes ?? defaultThemes,
    systemLight: options.systemLight ?? "light",
    systemDark: options.systemDark ?? "dark",
    cookie: options.cookie ?? defaultThemeCookie,
  };
}

/** Turns a stored string into a valid preference. Anything that is not one of `themes` is `system`. */
export function parseThemePreference(
  value: string | null | undefined,
  themes: readonly string[] = defaultThemes,
): ThemePreference {
  return typeof value === "string" && themes.includes(value) ? value : "system";
}

function storedValue(cookie: string): string {
  const prefix = `${cookie}=`;
  const row = document.cookie.split("; ").find((entry) => entry.startsWith(prefix));
  if (row === undefined) return "";
  try {
    return decodeURIComponent(row.slice(prefix.length));
  } catch {
    return "";
  }
}

/** Reads the stored preference in the browser. On the server it is always `system`. */
export function readThemeCookie(
  cookie: string = defaultThemeCookie,
  themes: readonly string[] = defaultThemes,
): ThemePreference {
  return BROWSER ? parseThemePreference(storedValue(cookie), themes) : "system";
}

const oneYear = 60 * 60 * 24 * 365;

/** Stores the preference. `system` is stored as the absence of the cookie. */
export function writeThemeCookie(cookie: string, preference: ThemePreference): void {
  // A Secure cookie is dropped on plain HTTP, which would lose the preference on a local server.
  const secure = location.protocol === "https:" ? "; Secure" : "";
  const attributes = `; Path=/; SameSite=Strict${secure}`;
  document.cookie =
    preference === "system"
      ? `${cookie}=${attributes}; Max-Age=0`
      : `${cookie}=${encodeURIComponent(preference)}${attributes}; Max-Age=${oneYear}`;
}

class ThemeState {
  // What is stored, valid or not. Whether it names a theme depends on the options.
  #stored = $state(BROWSER ? storedValue(defaultThemeCookie) : "");
  #options = $state.raw(withThemeDefaults());
  readonly #prefersDark = new MediaQuery("(prefers-color-scheme: dark)");

  /** The user's choice: a theme's name, or `"system"`. Set it to switch. */
  get preference(): ThemePreference {
    return parseThemePreference(this.#stored, this.#options.themes);
  }

  set preference(value: ThemePreference) {
    // This is module state, shared by every request on a server.
    if (!BROWSER) {
      if (DEV) console.warn("[@privaty/ui] theme.preference can only be set in the browser.");
      return;
    }
    this.#stored = value;
  }

  /**
   * The theme in effect. Undefined on the server, where the operating system's preference is
   * not known: style from the `data-theme` attribute instead of branching markup on this.
   */
  get resolved(): string | undefined {
    if (!BROWSER) return undefined;
    const preference = this.preference;
    if (preference !== "system") return preference;
    return this.#prefersDark.current ? this.#options.systemDark : this.#options.systemLight;
  }

  /** The preferences a toggle steps through: `system`, then each theme. */
  get preferences(): readonly ThemePreference[] {
    return ["system", ...this.#options.themes];
  }

  /** For `ThemeProvider`: the project's themes and cookie. Browser only. */
  configure(options: Required<ThemeOptions>): void {
    if (options.cookie !== this.#options.cookie) this.#stored = storedValue(options.cookie);
    this.#options = options;
  }
}

/**
 * The theme preference and the theme it resolves to. `ThemeProvider` applies it to the page and
 * stores it; read or set `theme.preference` from anywhere in the browser.
 */
export const theme = new ThemeState();
