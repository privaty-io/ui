export { cn, type UiClassGroups } from "./cn/cn.js";
export { getUiConfig, setUiConfig } from "./config/context.svelte.js";
export { defaultUiConfig } from "./config/defaults.js";
export { mergeUiConfig } from "./config/merge.js";
export type {
  IconName,
  PartialUiConfig,
  UiConfig,
  UiDefaults,
  UiFieldConfig,
  UiIcons,
  UiLabels,
  UiRecipes,
} from "./config/types.js";
export { default as Icon } from "./icon/icon.svelte";
export type { IconProps } from "./icon/types.js";
export {
  replace,
  type Recipe,
  type RecipeClasses,
  type RecipeOverride,
  type ReplacedClasses,
} from "./recipes/recipe.js";
export { switchTheme } from "./theming/switch-theme.js";
export { default as ThemeProvider } from "./theming/theme-provider.svelte";
export { themeHtmlAttributes, themeInitScript } from "./theming/theme-ssr.js";
export {
  defaultThemeCookie,
  parseThemePreference,
  readThemeCookie,
  theme,
} from "./theming/theme.svelte.js";
export type { ThemeOptions, ThemePreference, ThemeProviderProps } from "./theming/types.js";
export type {
  Alignment,
  Density,
  HeadingLevel,
  HourCycle,
  IconSource,
  Key,
  LabelPlacement,
  Orientation,
  Placement,
  Presentation,
  Side,
  Size,
  TimeGranularity,
  Tone,
} from "./types.js";
export type { VisuallyHiddenProps } from "./visually-hidden/types.js";
export { default as VisuallyHidden } from "./visually-hidden/visually-hidden.svelte";
