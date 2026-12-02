import { getContext, setContext } from "svelte";
import { defaultUiConfig } from "./defaults.js";
import { mergeUiConfig } from "./merge.js";
import type { PartialUiConfig, UiConfig } from "./types.js";

const contextKey = Symbol("privaty-ui.config");

type ReadConfig = () => UiConfig;

/**
 * Provides config to the calling component's subtree, merged over the config around it. Call it
 * while the component initializes.
 *
 * Pass a function to have the config follow the state it reads: `setUiConfig(() => ({ locale }))`
 * re-renders everything language-shaped when `locale` changes.
 */
export function setUiConfig(config: PartialUiConfig | (() => PartialUiConfig)): void {
  const outer = getContext<ReadConfig | undefined>(contextKey);
  const merged = $derived(
    mergeUiConfig(
      outer ? outer() : defaultUiConfig,
      typeof config === "function" ? config() : config,
    ),
  );
  setContext<ReadConfig>(contextKey, () => merged);
}

/**
 * The config in effect for the calling component. Call it while the component initializes.
 *
 * Read from the returned object where the value is used (`config.labels.sheet.close` in the
 * template or in a `$derived`), and the read follows later changes. A value copied out of it
 * during initialization is a snapshot.
 */
export function getUiConfig(): UiConfig {
  const read = getContext<ReadConfig | undefined>(contextKey) ?? (() => defaultUiConfig);
  // The defaults are only the proxy's nominal target: every read goes to the config in effect.
  return new Proxy(defaultUiConfig, {
    get: (_target, property): unknown => Reflect.get(read(), property),
    has: (_target, property) => Reflect.has(read(), property),
    ownKeys: () => Reflect.ownKeys(read()),
    getOwnPropertyDescriptor: (_target, property) => {
      const descriptor = Reflect.getOwnPropertyDescriptor(read(), property);
      return descriptor && { ...descriptor, configurable: true };
    },
    set: () => false,
    defineProperty: () => false,
    deleteProperty: () => false,
  });
}
