<!-- @component
Mount once, in the root layout. Applies the theme preference to the root element (`data-theme`
and `data-theme-preference`), follows the operating system while the preference is `system`,
stores the preference in a cookie, and sends every switch through `switchTheme`.
-->
<script lang="ts">
  import { BROWSER } from "esm-env";
  import { switchTheme } from "./switch-theme.js";
  import { themeInitScript } from "./theme-ssr.js";
  import { theme, withThemeDefaults, writeThemeCookie } from "./theme.svelte.js";
  import type { ThemeProviderProps } from "./types.js";

  const {
    themes,
    systemLight,
    systemDark,
    cookie,
    headScript = true,
  }: ThemeProviderProps = $props();

  // The themes and the cookie are configuration: read once, when the provider mounts.
  // svelte-ignore state_referenced_locally
  const options = withThemeDefaults({ themes, systemLight, systemDark, cookie });
  if (BROWSER) theme.configure(options);

  // The first run only confirms what the server or the pre-paint script already put on the root
  // element. Every later run is a real switch.
  let applied = false;

  $effect(() => {
    const { preference, resolved } = theme;
    const apply = (): void => {
      document.documentElement.dataset.theme = resolved;
      document.documentElement.dataset.themePreference = preference;
    };
    if (applied) switchTheme(apply);
    else apply();
    applied = true;
    writeThemeCookie(options.cookie, preference);
  });

  // Written without a literal opening script tag: the Svelte parser would read one as the end of
  // this block.
  const angle = String.fromCodePoint(60);
  const initScript = `${angle}script>${themeInitScript(options)}${angle}/script>`;
</script>

<svelte:head>
  {#if headScript}
    <!-- Our own constant, built from the provider's props. Never user input. -->
    {@html initScript}
  {/if}
</svelte:head>
