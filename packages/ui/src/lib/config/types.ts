import type { UiClassGroups } from "../cn/cn.js";
import type { RecipeOverride } from "../recipes/recipe.js";
import type { iconRecipe } from "../theme/recipes.js";
import type { IconSource, LabelPlacement } from "../types.js";

// The config types are interfaces so that another package of the family can add to them by
// declaration merging: its label group to UiLabels, its icons to UiIcons, its components to
// UiDefaults, its recipes to UiRecipes, and a top-level key of its own to UiConfig.

/** Every string the library renders by itself, grouped by component. */
export interface UiLabels {
  field: {
    /** The marker of a required field. */
    required: string;
    /** The marker of a field that is not required. */
    optional: string;
    /** Read out where a role cannot carry the required state. */
    requiredText: string;
  };
  sheet: {
    close: string;
  };
  themeToggle: {
    label: string;
    system: string;
    light: string;
    dark: string;
  };
}

/** Every icon the library renders by itself, by name. */
export interface UiIcons {
  check: IconSource;
  minus: IconSource;
  plus: IconSource;
  close: IconSource;
  chevronDown: IconSource;
  chevronUp: IconSource;
  chevronLeft: IconSource;
  chevronRight: IconSource;
  chevronsLeft: IconSource;
  chevronsRight: IconSource;
  search: IconSource;
  spinner: IconSource;
  calendar: IconSource;
  clock: IconSource;
  eye: IconSource;
  eyeOff: IconSource;
  more: IconSource;
  info: IconSource;
  positive: IconSource;
  warning: IconSource;
  critical: IconSource;
  externalLink: IconSource;
  upload: IconSource;
  copy: IconSource;
  themeSystem: IconSource;
  themeLight: IconSource;
  themeDark: IconSource;
}

/** The name of an icon in config. */
export type IconName = keyof UiIcons;

/** Default props per component, by the component's name. Each component adds its own entry. */
// oxlint-disable-next-line typescript/no-empty-object-type -- filled by declaration merging
export interface UiDefaults {}

/** Overrides and extensions of the class recipes, by recipe name. */
export interface UiRecipes {
  icon?: RecipeOverride<typeof iconRecipe>;
}

export interface UiFieldConfig {
  /** Default label placement for box and group controls. */
  labelPlacement: LabelPlacement;
  /** Which fields get a visible marker. */
  marker: "required" | "optional" | "none";
}

export interface UiConfig {
  /** BCP 47 tag. Undefined means the runtime's default locale. */
  locale?: string;
  field: UiFieldConfig;
  labels: UiLabels;
  icons: UiIcons;
  defaults: UiDefaults;
  recipes: UiRecipes;
  /** The project's own Tailwind theme names, so class merging knows them. */
  classGroups?: UiClassGroups;
}

type Groups<T> = { [Group in keyof T]?: Partial<T[Group]> };

/** The same shape as `UiConfig`, with every key optional at every level. */
export type PartialUiConfig = {
  [Key in keyof UiConfig]?: Key extends "labels" | "defaults"
    ? Groups<UiConfig[Key]>
    : Key extends "locale" | "recipes" | "classGroups"
      ? UiConfig[Key]
      : Partial<NonNullable<UiConfig[Key]>>;
};
