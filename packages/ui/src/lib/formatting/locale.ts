import { getUiConfig } from "../config/context.svelte.js";

/**
 * The locale of the config in effect, where there is a component to ask: while one initializes
 * or renders. Anywhere else (an event handler, a module) there is no config to read, and the
 * answer is undefined, which `Intl` takes as the runtime's own locale.
 */
export function contextLocale(): string | undefined {
  try {
    return getUiConfig().locale;
  } catch {
    return undefined;
  }
}
