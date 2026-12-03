import type { RecipeOverride } from "../recipes/recipe.js";
import type {
  alertRecipe,
  backdropRecipe,
  badgeRecipe,
  buttonRecipe,
  canvasRecipe,
  checkboxGroupRecipe,
  checkboxRecipe,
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
  kbdRecipe,
  linkRecipe,
  loadingOverlayRecipe,
  numberInputRecipe,
  passwordInputRecipe,
  pressableRecipe,
  progressRecipe,
  radioGroupRecipe,
  scrollAreaRecipe,
  searchInputRecipe,
  skeletonRecipe,
  skipLinkRecipe,
  spinnerRecipe,
  popoverRecipe,
  popupRecipe,
  switchRecipe,
  tooltipRecipe,
  truncateRecipe,
  tagRecipe,
  textareaRecipe,
  textInputRecipe,
  themeToggleRecipe,
  tileHeaderRecipe,
  tileRecipe,
  toggleButtonRecipe,
} from "../theme/recipes.js";

/** Overrides and extensions of the class recipes, by recipe name. */
export interface UiRecipes {
  alert?: RecipeOverride<typeof alertRecipe>;
  backdrop?: RecipeOverride<typeof backdropRecipe>;
  badge?: RecipeOverride<typeof badgeRecipe>;
  button?: RecipeOverride<typeof buttonRecipe>;
  canvas?: RecipeOverride<typeof canvasRecipe>;
  checkbox?: RecipeOverride<typeof checkboxRecipe>;
  checkboxGroup?: RecipeOverride<typeof checkboxGroupRecipe>;
  confirmDialog?: RecipeOverride<typeof confirmDialogRecipe>;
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
  kbd?: RecipeOverride<typeof kbdRecipe>;
  link?: RecipeOverride<typeof linkRecipe>;
  loadingOverlay?: RecipeOverride<typeof loadingOverlayRecipe>;
  numberInput?: RecipeOverride<typeof numberInputRecipe>;
  passwordInput?: RecipeOverride<typeof passwordInputRecipe>;
  popover?: RecipeOverride<typeof popoverRecipe>;
  popup?: RecipeOverride<typeof popupRecipe>;
  pressable?: RecipeOverride<typeof pressableRecipe>;
  progress?: RecipeOverride<typeof progressRecipe>;
  radioGroup?: RecipeOverride<typeof radioGroupRecipe>;
  scrollArea?: RecipeOverride<typeof scrollAreaRecipe>;
  searchInput?: RecipeOverride<typeof searchInputRecipe>;
  skeleton?: RecipeOverride<typeof skeletonRecipe>;
  skipLink?: RecipeOverride<typeof skipLinkRecipe>;
  spinner?: RecipeOverride<typeof spinnerRecipe>;
  switch?: RecipeOverride<typeof switchRecipe>;
  tag?: RecipeOverride<typeof tagRecipe>;
  textarea?: RecipeOverride<typeof textareaRecipe>;
  textInput?: RecipeOverride<typeof textInputRecipe>;
  themeToggle?: RecipeOverride<typeof themeToggleRecipe>;
  tile?: RecipeOverride<typeof tileRecipe>;
  tileHeader?: RecipeOverride<typeof tileHeaderRecipe>;
  toggleButton?: RecipeOverride<typeof toggleButtonRecipe>;
  tooltip?: RecipeOverride<typeof tooltipRecipe>;
  truncate?: RecipeOverride<typeof truncateRecipe>;
}
