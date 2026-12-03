import type { AlertProps } from "../alert/types.js";
import type { BadgeProps } from "../badge/types.js";
import type { ButtonProps } from "../button/types.js";
import type { CheckboxGroupProps } from "../checkbox-group/types.js";
import type { CheckboxProps } from "../checkbox/types.js";
import type { UiClassGroups } from "../cn/cn.js";
import type { ConfirmDialogProps } from "../confirm-dialog/types.js";
import type { DialogProps } from "../dialog/types.js";
import type { DividerProps } from "../divider/types.js";
import type { DrawerProps } from "../drawer/types.js";
import type { EmptyStateProps } from "../empty-state/types.js";
import type { FieldMarker } from "../field/context.svelte.js";
import type { FieldProps } from "../field/types.js";
import type { FieldsetProps } from "../fieldset/types.js";
import type { IconButtonProps } from "../icon-button/types.js";
import type { ModalProps } from "../layers/types.js";
import type { LinkProps } from "../link/types.js";
import type { LoadingOverlayProps } from "../loading-overlay/types.js";
import type { NumberInputProps } from "../number-input/types.js";
import type { PasswordInputProps } from "../password-input/types.js";
import type { ProgressProps } from "../progress/types.js";
import type { RadioGroupProps } from "../radio-group/types.js";
import type { ScrollAreaProps } from "../scroll-area/types.js";
import type { SearchInputProps } from "../search-input/types.js";
import type { SheetProps } from "../sheet/types.js";
import type { SkeletonProps } from "../skeleton/types.js";
import type { SkipLinkProps } from "../skip-link/types.js";
import type { SpinnerProps } from "../spinner/types.js";
import type { PopoverProps } from "../popover/types.js";
import type { SwitchProps } from "../switch/types.js";
import type { TooltipProps } from "../tooltip/types.js";
import type { TagProps } from "../tag/types.js";
import type { TextInputProps } from "../text-input/types.js";
import type { TextareaProps } from "../textarea/types.js";
import type { ThemeToggleProps } from "../theming/types.js";
import type { TileHeaderProps } from "../tile-header/types.js";
import type { TileProps } from "../tile/types.js";
import type { ToggleButtonDefaults } from "../toggle-button/types.js";
import type { TruncateProps } from "../truncate/types.js";
import type { IconSource, LabelPlacement } from "../types.js";
import type { UiRecipes } from "./recipe-types.js";

export type { UiRecipes } from "./recipe-types.js";

// The config types are interfaces so that another package of the family can add to them by
// declaration merging: its label group to UiLabels, its icons to UiIcons, its components to
// UiDefaults, its recipes to UiRecipes, and a top-level key of its own to UiConfig.

/** Every string the library renders by itself, grouped by component. */
export interface UiLabels {
  alert: {
    /** The name of the button that dismisses an alert. */
    close: string;
  };
  button: {
    /** Announced after the button's name while it is busy: "Save: Loading". */
    loading: string;
  };
  confirmDialog: {
    confirm: string;
    cancel: string;
    /** The label of the field the phrase is typed into. */
    phrase: (phrase: string) => string;
  };
  dialog: {
    close: string;
  };
  drawer: {
    close: string;
  };
  field: {
    /** The marker of a required field. */
    required: string;
    /** The marker of a field that is not required. */
    optional: string;
    /** Read out where a role cannot carry the required state. */
    requiredText: string;
  };
  link: {
    /** Read after the text of a link that opens in a new tab. */
    external: string;
  };
  loadingOverlay: {
    /** Announced when the veil of a region that is being reloaded shows. */
    label: string;
  };
  numberInput: {
    /** The names of the stepper buttons. */
    increment: string;
    decrement: string;
    /** Announced when a typed number was clamped or rounded: "Changed to 10". */
    corrected: (value: string) => string;
  };
  passwordInput: {
    /** The name of the button that shows and hides the text. Its pressed state says which. */
    reveal: string;
  };
  searchInput: {
    /** The name of the button that empties the search. */
    clear: string;
  };
  sheet: {
    close: string;
  };
  skipLink: {
    label: string;
  };
  spinner: {
    label: string;
  };
  switch: {
    /** Announced after the switch's name when a save failed and it went back: to on, to off. */
    revertedOn: string;
    revertedOff: string;
  };
  tag: {
    /** Read before the tag's text, as the name of its remove button. */
    remove: string;
  };
  textarea: {
    /** The text of the counter: "12 / 500" with a limit, "12" without. */
    counter: (count: number, limit?: number) => string;
    /** Announced when the text reaches `maxlength`. */
    limitReached: string;
  };
  textInput: {
    /** The name of the button that empties the input. */
    clear: string;
    /** The text of the counter: "12 / 80" with a limit, "12" without. */
    counter: (count: number, limit?: number) => string;
    /** Announced when the text reaches `maxlength`. */
    limitReached: string;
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

/**
 * Default props per component, by the component's name. An entry lists the props that can be
 * defaulted: the ones that configure appearance or behavior. A component with none has no entry.
 */
type ModalDefaults<Props extends ModalProps & { size?: unknown }> = Pick<
  Props,
  "size" | "closeButton" | "closeOnEscape" | "closeOnOutsidePress" | "keepMounted"
>;

export interface UiDefaults {
  Alert?: Pick<AlertProps, "tone" | "variant" | "dismissible" | "politeness">;
  Badge?: Pick<BadgeProps, "tone" | "variant" | "size">;
  Button?: Pick<ButtonProps, "variant" | "tone" | "size" | "type">;
  Checkbox?: Pick<CheckboxProps, "labelPlacement" | "size">;
  CheckboxGroup?: Pick<CheckboxGroupProps, "labelPlacement" | "size" | "orientation">;
  ConfirmDialog?: Pick<
    ConfirmDialogProps,
    "tone" | "size" | "closeOnEscape" | "closeOnOutsidePress"
  >;
  Dialog?: ModalDefaults<DialogProps>;
  Divider?: Pick<DividerProps, "orientation">;
  Drawer?: ModalDefaults<DrawerProps> & Pick<DrawerProps, "side">;
  EmptyState?: Pick<EmptyStateProps, "headingLevel" | "size">;
  Field?: Pick<FieldProps, "variant" | "labelPlacement" | "size">;
  Fieldset?: Pick<FieldsetProps, "size" | "labelPlacement" | "marker">;
  IconButton?: Pick<IconButtonProps, "variant" | "tone" | "size" | "type" | "tooltip">;
  Link?: Pick<LinkProps, "variant" | "tone" | "size">;
  LoadingOverlay?: Pick<LoadingOverlayProps, "size">;
  NumberInput?: Pick<NumberInputProps, "labelPlacement" | "size" | "steppers">;
  PasswordInput?: Pick<PasswordInputProps, "labelPlacement" | "size" | "revealable">;
  Popover?: Pick<
    PopoverProps,
    | "placement"
    | "offset"
    | "closeOnEscape"
    | "closeOnOutsidePress"
    | "closeOnFocusOut"
    | "keepMounted"
  >;
  Progress?: Pick<
    ProgressProps,
    "variant" | "tone" | "size" | "labelPlacement" | "showValue" | "formatValue"
  >;
  RadioGroup?: Pick<RadioGroupProps, "labelPlacement" | "size" | "orientation">;
  ScrollArea?: Pick<ScrollAreaProps, "orientation" | "shadows">;
  SearchInput?: Pick<SearchInputProps, "labelPlacement" | "size" | "clearable">;
  Sheet?: Pick<SheetProps, "closeOnEscape" | "closeOnOutsidePress" | "keepMounted">;
  Skeleton?: Pick<SkeletonProps, "variant" | "lines">;
  SkipLink?: Pick<SkipLinkProps, "href">;
  Spinner?: Pick<SpinnerProps, "size">;
  Switch?: Pick<SwitchProps, "labelPlacement" | "size">;
  Tag?: Pick<TagProps, "size">;
  Textarea?: Pick<TextareaProps, "labelPlacement" | "size" | "rows" | "maxRows" | "counter">;
  TextInput?: Pick<TextInputProps, "labelPlacement" | "size" | "clearable" | "counter">;
  ThemeToggle?: Pick<ThemeToggleProps, "variant" | "size" | "tooltip">;
  Tile?: Pick<TileProps, "variant" | "headingLevel" | "flush">;
  TileHeader?: Pick<TileHeaderProps, "headingLevel">;
  ToggleButton?: ToggleButtonDefaults;
  Tooltip?: Pick<TooltipProps, "openDelay" | "closeDelay" | "placement" | "offset">;
  Truncate?: Pick<TruncateProps, "lines" | "tooltip" | "focusable" | "placement">;
}

export interface UiFieldConfig {
  /** Default label placement for box and group controls. */
  labelPlacement: LabelPlacement;
  /** Which fields get a visible marker. */
  marker: FieldMarker;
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
