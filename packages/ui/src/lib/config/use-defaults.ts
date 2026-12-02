import { DEV } from "esm-env";
import { getUiConfig } from "./context.svelte.js";
import type { UiDefaults } from "./types.js";

const warned = new Set<string>();

function warnAboutOtherKeys(name: string, group: object, defaultable: readonly string[]): void {
  for (const key of Object.keys(group)) {
    const id = `${name}.${key}`;
    if (!defaultable.includes(key) && !warned.has(id)) {
      warned.add(id);
      console.warn(
        `[@privaty/ui] defaults.${name}.${key} is ignored: "${key}" cannot be defaulted. ` +
          `${name} takes defaults for ${defaultable.join(", ")}.`,
      );
    }
  }
}

/**
 * A component's default props from config. Call it while the component initializes, and call
 * what it returns where a prop is resolved, so the prop follows a change of config:
 *
 *   const defaults = useDefaults("Button", buttonDefaultable);
 *   const variant = $derived(variantProp ?? defaults()?.variant ?? "secondary");
 *
 * `defaultable` lists the props config may set. An entry for any other prop is ignored, with a
 * warning in development.
 */
export function useDefaults<Name extends keyof UiDefaults>(
  name: Name,
  defaultable: readonly string[],
): () => UiDefaults[Name] {
  const config = getUiConfig();
  return () => {
    const group = config.defaults[name];
    if (DEV && group) warnAboutOtherKeys(name, group, defaultable);
    return group;
  };
}
