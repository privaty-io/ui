<!-- @component
A button that steps to the next theme preference: `system`, then each theme in order. For anything
other than a cycle (a menu of themes, a settings page), set `theme.preference` directly.
-->
<script lang="ts">
  import { DEV } from "esm-env";
  import { getUiConfig } from "../config/context.svelte.js";
  import { useDefaults } from "../config/use-defaults.js";
  import IconButton from "../icon-button/icon-button.svelte";
  import type { IconSource } from "../types.js";
  import { setThemeToggleContext } from "./theme-toggle-context.js";
  import ThemeToggleIcons from "./theme-toggle-icons.svelte";
  import { theme } from "./theme.svelte.js";
  import type { ThemeToggleProps } from "./types.js";

  let {
    label,
    icons,
    variant,
    size,
    tooltip,
    onclick,
    ref = $bindable(),
    ...rest
  }: ThemeToggleProps = $props();

  const uid = $props.id();
  const config = getUiConfig();
  const defaults = useDefaults("ThemeToggle", ["variant", "size", "tooltip"]);

  const entries = $derived.by(() => {
    const builtIn: Record<string, IconSource> = {
      system: config.icons.themeSystem,
      light: config.icons.themeLight,
      dark: config.icons.themeDark,
    };
    const names: Record<string, string | undefined> = config.labels.themeToggle;
    return Object.entries({ ...builtIn, ...icons }).map(([preference, icon]) => ({
      preference,
      icon,
      label: names[preference] ?? preference,
    }));
  });

  // What the root element says, and not `theme.preference`: the attribute is what the recipe's
  // selectors read, and during a switch it changes a moment later than the state does.
  let current = $state<string>();

  $effect(() => {
    const root = document.documentElement;
    const read = (): void => {
      current = root.dataset.themePreference ?? "system";
    };
    read();
    const observer = new MutationObserver(read);
    observer.observe(root, { attributes: true, attributeFilter: ["data-theme-preference"] });
    return () => {
      observer.disconnect();
    };
  });

  $effect(() => {
    if (DEV && current !== undefined && !entries.some((entry) => entry.preference === current)) {
      console.warn(
        `[@privaty/ui] ThemeToggle: no icon for the "${current}" theme. Pass one in icons.`,
      );
    }
  });

  setThemeToggleContext({
    get entries() {
      return entries;
    },
    descriptionId: `${uid}-description`,
    get current() {
      return current;
    },
  });

  function step(event: MouseEvent & { currentTarget: EventTarget & HTMLButtonElement }): unknown {
    const result: unknown = onclick?.(event);
    if (!event.defaultPrevented) {
      const all = theme.preferences;
      theme.preference = all[(all.indexOf(theme.preference) + 1) % all.length] ?? "system";
    }
    return result;
  }
</script>

<IconButton
  data-ui="theme-toggle"
  aria-describedby="{uid}-description"
  {...rest}
  bind:ref
  icon={ThemeToggleIcons}
  label={label ?? config.labels.themeToggle.label}
  variant={variant ?? defaults()?.variant}
  size={size ?? defaults()?.size}
  tooltip={tooltip ?? defaults()?.tooltip}
  onclick={step}
/>
