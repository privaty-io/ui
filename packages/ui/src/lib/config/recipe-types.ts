import type { RecipeOverride } from "../recipes/recipe.js";
import type {
  alertRecipe,
  backdropRecipe,
  badgeRecipe,
  buttonRecipe,
  canvasRecipe,
  checkboxGroupRecipe,
  checkboxRecipe,
  calendarRecipe,
  dateInputRecipe,
  datePickerRecipe,
  dateRangePickerRecipe,
  monthPickerRecipe,
  weekPickerRecipe,
  timeInputRecipe,
  timePickerRecipe,
  collapsibleRecipe,
  comboboxRecipe,
  confirmDialogRecipe,
  dialogRecipe,
  drawerRecipe,
  sheetRecipe,
  controlRecipe,
  dividerRecipe,
  emptyStateRecipe,
  fieldRecipe,
  fieldsetRecipe,
  iconButtonRecipe,
  iconRecipe,
  itemRecipe,
  kbdRecipe,
  linkRecipe,
  loadingOverlayRecipe,
  menuGroupRecipe,
  menuItemRecipe,
  menuRecipe,
  menuSeparatorRecipe,
  multiSelectRecipe,
  numberInputRecipe,
  paginationRecipe,
  passwordInputRecipe,
  pressableRecipe,
  progressRecipe,
  radioGroupRecipe,
  scrollAreaRecipe,
  searchInputRecipe,
  segmentedControlRecipe,
  selectRecipe,
  skeletonRecipe,
  skipLinkRecipe,
  spinnerRecipe,
  popoverRecipe,
  popupRecipe,
  switchRecipe,
  tooltipRecipe,
  truncateRecipe,
  tabRecipe,
  tabsRecipe,
  tagRecipe,
  tagsInputRecipe,
  textareaRecipe,
  textInputRecipe,
  themeToggleRecipe,
  tileHeaderRecipe,
  tileRecipe,
  toasterRecipe,
  toastRecipe,
  toggleButtonRecipe,
} from "../theme/recipes.js";

/** Overrides and extensions of the class recipes, by recipe name. */
export interface UiRecipes {
  alert?: RecipeOverride<typeof alertRecipe>;
  backdrop?: RecipeOverride<typeof backdropRecipe>;
  badge?: RecipeOverride<typeof badgeRecipe>;
  button?: RecipeOverride<typeof buttonRecipe>;
  calendar?: RecipeOverride<typeof calendarRecipe>;
  canvas?: RecipeOverride<typeof canvasRecipe>;
  checkbox?: RecipeOverride<typeof checkboxRecipe>;
  collapsible?: RecipeOverride<typeof collapsibleRecipe>;
  checkboxGroup?: RecipeOverride<typeof checkboxGroupRecipe>;
  combobox?: RecipeOverride<typeof comboboxRecipe>;
  confirmDialog?: RecipeOverride<typeof confirmDialogRecipe>;
  dateInput?: RecipeOverride<typeof dateInputRecipe>;
  datePicker?: RecipeOverride<typeof datePickerRecipe>;
  dateRangePicker?: RecipeOverride<typeof dateRangePickerRecipe>;
  dialog?: RecipeOverride<typeof dialogRecipe>;
  drawer?: RecipeOverride<typeof drawerRecipe>;
  sheet?: RecipeOverride<typeof sheetRecipe>;
  control?: RecipeOverride<typeof controlRecipe>;
  divider?: RecipeOverride<typeof dividerRecipe>;
  emptyState?: RecipeOverride<typeof emptyStateRecipe>;
  field?: RecipeOverride<typeof fieldRecipe>;
  fieldset?: RecipeOverride<typeof fieldsetRecipe>;
  icon?: RecipeOverride<typeof iconRecipe>;
  iconButton?: RecipeOverride<typeof iconButtonRecipe>;
  item?: RecipeOverride<typeof itemRecipe>;
  kbd?: RecipeOverride<typeof kbdRecipe>;
  link?: RecipeOverride<typeof linkRecipe>;
  loadingOverlay?: RecipeOverride<typeof loadingOverlayRecipe>;
  menu?: RecipeOverride<typeof menuRecipe>;
  menuGroup?: RecipeOverride<typeof menuGroupRecipe>;
  menuItem?: RecipeOverride<typeof menuItemRecipe>;
  menuSeparator?: RecipeOverride<typeof menuSeparatorRecipe>;
  monthPicker?: RecipeOverride<typeof monthPickerRecipe>;
  multiSelect?: RecipeOverride<typeof multiSelectRecipe>;
  numberInput?: RecipeOverride<typeof numberInputRecipe>;
  passwordInput?: RecipeOverride<typeof passwordInputRecipe>;
  pagination?: RecipeOverride<typeof paginationRecipe>;
  popover?: RecipeOverride<typeof popoverRecipe>;
  popup?: RecipeOverride<typeof popupRecipe>;
  pressable?: RecipeOverride<typeof pressableRecipe>;
  progress?: RecipeOverride<typeof progressRecipe>;
  radioGroup?: RecipeOverride<typeof radioGroupRecipe>;
  scrollArea?: RecipeOverride<typeof scrollAreaRecipe>;
  searchInput?: RecipeOverride<typeof searchInputRecipe>;
  segmentedControl?: RecipeOverride<typeof segmentedControlRecipe>;
  select?: RecipeOverride<typeof selectRecipe>;
  skeleton?: RecipeOverride<typeof skeletonRecipe>;
  skipLink?: RecipeOverride<typeof skipLinkRecipe>;
  spinner?: RecipeOverride<typeof spinnerRecipe>;
  switch?: RecipeOverride<typeof switchRecipe>;
  tab?: RecipeOverride<typeof tabRecipe>;
  tabs?: RecipeOverride<typeof tabsRecipe>;
  tag?: RecipeOverride<typeof tagRecipe>;
  tagsInput?: RecipeOverride<typeof tagsInputRecipe>;
  textarea?: RecipeOverride<typeof textareaRecipe>;
  textInput?: RecipeOverride<typeof textInputRecipe>;
  themeToggle?: RecipeOverride<typeof themeToggleRecipe>;
  timeInput?: RecipeOverride<typeof timeInputRecipe>;
  timePicker?: RecipeOverride<typeof timePickerRecipe>;
  tile?: RecipeOverride<typeof tileRecipe>;
  tileHeader?: RecipeOverride<typeof tileHeaderRecipe>;
  toast?: RecipeOverride<typeof toastRecipe>;
  toaster?: RecipeOverride<typeof toasterRecipe>;
  toggleButton?: RecipeOverride<typeof toggleButtonRecipe>;
  tooltip?: RecipeOverride<typeof tooltipRecipe>;
  weekPicker?: RecipeOverride<typeof weekPickerRecipe>;
  truncate?: RecipeOverride<typeof truncateRecipe>;
}
