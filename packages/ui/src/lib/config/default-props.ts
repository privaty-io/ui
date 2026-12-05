import type { AlertProps } from "../alert/types.js";
import type { BadgeProps } from "../badge/types.js";
import type { ButtonProps } from "../button/types.js";
import type { CheckboxGroupProps } from "../checkbox-group/types.js";
import type { CheckboxProps } from "../checkbox/types.js";
import type { CalendarProps } from "../calendar/types.js";
import type { DateInputProps } from "../date-input/types.js";
import type { datePickerDefaultable, DatePickerProps } from "../date-picker/types.js";
import type {
  dateRangePickerDefaultable,
  DateRangePickerProps,
} from "../date-range-picker/types.js";
import type { CollapsibleProps } from "../collapsible/types.js";
import type { ComboboxProps } from "../combobox/types.js";
import type { ConfirmDialogProps } from "../confirm-dialog/types.js";
import type { DialogProps } from "../dialog/types.js";
import type { DividerProps } from "../divider/types.js";
import type { DrawerProps } from "../drawer/types.js";
import type { EmptyStateProps } from "../empty-state/types.js";
import type { FieldProps } from "../field/types.js";
import type { FieldsetProps } from "../fieldset/types.js";
import type { IconButtonProps } from "../icon-button/types.js";
import type { ModalProps } from "../layers/types.js";
import type { LinkProps } from "../link/types.js";
import type { LoadingOverlayProps } from "../loading-overlay/types.js";
import type { NumberInputProps } from "../number-input/types.js";
import type { paginationDefaultable, PaginationProps } from "../pagination/types.js";
import type { PasswordInputProps } from "../password-input/types.js";
import type { ProgressProps } from "../progress/types.js";
import type { RadioGroupProps } from "../radio-group/types.js";
import type { ScrollAreaProps } from "../scroll-area/types.js";
import type { SearchInputProps } from "../search-input/types.js";
import type { SegmentedControlProps } from "../segmented-control/types.js";
import type {
  MenuCheckboxItemProps,
  MenuItemProps,
  MenuProps,
  MenuRadioItemProps,
} from "../menu/types.js";
import type { MultiSelectProps } from "../multi-select/types.js";
import type { SelectProps } from "../select/types.js";
import type { SheetProps } from "../sheet/types.js";
import type { SkeletonProps } from "../skeleton/types.js";
import type { SkipLinkProps } from "../skip-link/types.js";
import type { SpinnerProps } from "../spinner/types.js";
import type { PopoverProps } from "../popover/types.js";
import type { SwitchProps } from "../switch/types.js";
import type { TooltipProps } from "../tooltip/types.js";
import type { TabsProps } from "../tabs/types.js";
import type { TagProps } from "../tag/types.js";
import type { TagsInputProps } from "../tags-input/types.js";
import type { TextInputProps } from "../text-input/types.js";
import type { TextareaProps } from "../textarea/types.js";
import type { ThemeToggleProps } from "../theming/types.js";
import type { monthPickerDefaultable, MonthPickerProps } from "../month-picker/types.js";
import type { TimeInputProps } from "../time-input/types.js";
import type { timePickerDefaultable, TimePickerProps } from "../time-picker/types.js";
import type { weekPickerDefaultable, WeekPickerProps } from "../week-picker/types.js";
import type { TileHeaderProps } from "../tile-header/types.js";
import type { TileProps } from "../tile/types.js";
import type { toasterDefaultable, ToasterProps } from "../toast/types.js";
import type { ToggleButtonDefaults } from "../toggle-button/types.js";
import type { TruncateProps } from "../truncate/types.js";

// Declared as an interface so that another package of the family can add its components by
// declaration merging.

type ModalDefaults<Props extends ModalProps & { size?: unknown }> = Pick<
  Props,
  "size" | "closeButton" | "closeOnEscape" | "closeOnOutsidePress" | "keepMounted"
>;

/**
 * Default props per component, by the component's name. An entry lists the props that can be
 * defaulted: the ones that configure appearance or behavior. A component with none has no entry.
 */
export interface UiDefaults {
  Alert?: Pick<AlertProps, "tone" | "variant" | "dismissible" | "politeness">;
  Badge?: Pick<BadgeProps, "tone" | "variant" | "size">;
  Button?: Pick<ButtonProps, "variant" | "tone" | "size" | "type">;
  Checkbox?: Pick<CheckboxProps, "labelPlacement" | "size">;
  CheckboxGroup?: Pick<CheckboxGroupProps, "labelPlacement" | "size" | "orientation">;
  Calendar?: Pick<
    CalendarProps,
    "labelPlacement" | "size" | "months" | "weekNumbers" | "fixedWeeks" | "firstDayOfWeek"
  >;
  Collapsible?: Pick<CollapsibleProps, "keepMounted">;
  Combobox?: Pick<
    ComboboxProps,
    | "labelPlacement"
    | "size"
    | "clearable"
    | "placement"
    | "offset"
    | "closeOnEscape"
    | "closeOnOutsidePress"
    | "closeOnFocusOut"
    | "keepMounted"
  >;
  ConfirmDialog?: Pick<
    ConfirmDialogProps,
    "tone" | "size" | "closeOnEscape" | "closeOnOutsidePress"
  >;
  DateInput?: Pick<DateInputProps, "labelPlacement" | "size" | "clearable">;
  DatePicker?: Pick<DatePickerProps, (typeof datePickerDefaultable)[number]>;
  DateRangePicker?: Pick<DateRangePickerProps, (typeof dateRangePickerDefaultable)[number]>;
  Dialog?: ModalDefaults<DialogProps>;
  Divider?: Pick<DividerProps, "orientation">;
  Drawer?: ModalDefaults<DrawerProps> & Pick<DrawerProps, "side">;
  EmptyState?: Pick<EmptyStateProps, "headingLevel" | "size">;
  Field?: Pick<FieldProps, "variant" | "labelPlacement" | "size">;
  Fieldset?: Pick<FieldsetProps, "size" | "labelPlacement" | "marker">;
  IconButton?: Pick<IconButtonProps, "variant" | "tone" | "size" | "type" | "tooltip">;
  Link?: Pick<LinkProps, "variant" | "tone" | "size">;
  LoadingOverlay?: Pick<LoadingOverlayProps, "size">;
  Menu?: Pick<
    MenuProps,
    | "placement"
    | "offset"
    | "closeOnEscape"
    | "closeOnOutsidePress"
    | "closeOnFocusOut"
    | "closeOnSelect"
    | "keepMounted"
  >;
  MenuCheckboxItem?: Pick<MenuCheckboxItemProps, "closeOnSelect">;
  MenuItem?: Pick<MenuItemProps, "closeOnSelect">;
  MenuRadioItem?: Pick<MenuRadioItemProps, "closeOnSelect">;
  MonthPicker?: Pick<MonthPickerProps, (typeof monthPickerDefaultable)[number]>;
  MultiSelect?: Pick<
    MultiSelectProps,
    | "labelPlacement"
    | "size"
    | "clearable"
    | "searchable"
    | "placement"
    | "offset"
    | "closeOnEscape"
    | "closeOnOutsidePress"
    | "closeOnFocusOut"
    | "closeOnSelect"
    | "keepMounted"
  >;
  NumberInput?: Pick<NumberInputProps, "labelPlacement" | "size" | "steppers">;
  Pagination?: Pick<PaginationProps, (typeof paginationDefaultable)[number]>;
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
  SegmentedControl?: Pick<SegmentedControlProps, "labelPlacement" | "size">;
  Select?: Pick<
    SelectProps,
    | "labelPlacement"
    | "size"
    | "clearable"
    | "searchable"
    | "placement"
    | "offset"
    | "closeOnEscape"
    | "closeOnOutsidePress"
    | "closeOnFocusOut"
    | "keepMounted"
  >;
  Sheet?: Pick<SheetProps, "closeOnEscape" | "closeOnOutsidePress" | "keepMounted">;
  Skeleton?: Pick<SkeletonProps, "variant" | "lines">;
  SkipLink?: Pick<SkipLinkProps, "href">;
  Spinner?: Pick<SpinnerProps, "size">;
  Switch?: Pick<SwitchProps, "labelPlacement" | "size">;
  Tabs?: Pick<TabsProps, "orientation" | "variant" | "activation" | "size" | "keepMounted">;
  Tag?: Pick<TagProps, "size">;
  TagsInput?: Pick<TagsInputProps, "labelPlacement" | "size" | "clearable" | "separators">;
  Textarea?: Pick<TextareaProps, "labelPlacement" | "size" | "rows" | "maxRows" | "counter">;
  TextInput?: Pick<TextInputProps, "labelPlacement" | "size" | "clearable" | "counter">;
  TimeInput?: Pick<
    TimeInputProps,
    "labelPlacement" | "size" | "clearable" | "hourCycle" | "granularity"
  >;
  TimePicker?: Pick<TimePickerProps, (typeof timePickerDefaultable)[number]>;
  ThemeToggle?: Pick<ThemeToggleProps, "variant" | "size" | "tooltip">;
  Tile?: Pick<TileProps, "variant" | "headingLevel" | "flush">;
  TileHeader?: Pick<TileHeaderProps, "headingLevel">;
  Toaster?: Pick<ToasterProps, (typeof toasterDefaultable)[number]>;
  ToggleButton?: ToggleButtonDefaults;
  Tooltip?: Pick<TooltipProps, "openDelay" | "closeDelay" | "placement" | "offset">;
  WeekPicker?: Pick<WeekPickerProps, (typeof weekPickerDefaultable)[number]>;
  Truncate?: Pick<TruncateProps, "lines" | "tooltip" | "focusable" | "placement">;
}
