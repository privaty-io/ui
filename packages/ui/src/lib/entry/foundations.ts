// What everything else is built on: config, theme, icons, the announcer, formatting, the
// option contract, positioning and the shared types.

export { announce, type AnnounceOptions, type Politeness } from "../announcer/announcer.js";
export { cn, type UiClassGroups } from "../cn/cn.js";
export type { ChoiceOptionArgs } from "../collection/choice.js";
export { matchesQuery, type OptionFilter } from "../collection/filter.js";
export type { EmptyArgs, OptionArgs } from "../collection/listbox.js";
export { toOptions, type OptionMap, type RecordOption } from "../collection/options.js";
export type {
  OptionEntry,
  OptionGroup,
  OptionItem,
  OptionOf,
  Options,
  OptionValue,
  OptionValueOf,
} from "../collection/types.js";
export { getUiConfig, setUiConfig } from "../config/context.svelte.js";
export { defaultUiConfig } from "../config/defaults.js";
export { mergeUiConfig } from "../config/merge.js";
export type {
  IconName,
  PartialUiConfig,
  UiConfig,
  UiDefaults,
  UiFieldConfig,
  UiIcons,
  UiLabels,
  UiRecipes,
} from "../config/types.js";
export { getUiViewport, type UiViewport } from "../presentation/viewport.svelte.js";
export { default as Icon } from "../icon/icon.svelte";
export type { IconProps } from "../icon/types.js";
export type {
  CloseReason,
  ModalClasses,
  ModalContentArgs,
  ModalProps,
  TriggerArgs,
  TriggerProps,
} from "../layers/types.js";
export { formatNumber, parseNumber, type FormatNumberOptions } from "../formatting/number.js";
export { anchorTo, type AnchorToOptions } from "../positioning/anchor-to.js";
export {
  computeAnchorPosition,
  type AnchorPositionOptions,
  type AnchorRect,
} from "../positioning/compute.js";
export {
  replace,
  type Recipe,
  type RecipeClasses,
  type RecipeOverride,
  type ReplacedClasses,
} from "../recipes/recipe.js";
export { switchTheme } from "../theming/switch-theme.js";
export { default as ThemeProvider } from "../theming/theme-provider.svelte";
export { default as ThemeToggle } from "../theming/theme-toggle.svelte";
export { themeHtmlAttributes, themeInitScript } from "../theming/theme-ssr.js";
export {
  defaultThemeCookie,
  parseThemePreference,
  readThemeCookie,
  theme,
} from "../theming/theme.svelte.js";
export type {
  ThemeOptions,
  ThemePreference,
  ThemeProviderProps,
  ThemeToggleProps,
} from "../theming/types.js";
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
} from "../types.js";
export type { VisuallyHiddenProps } from "../visually-hidden/types.js";
export { default as VisuallyHidden } from "../visually-hidden/visually-hidden.svelte";
