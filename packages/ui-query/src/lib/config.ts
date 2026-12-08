import type { OperatorName, QueryIssue } from "@privaty/query";
import type { IconSource, UiConfig } from "@privaty/ui";
import type { RecipeOverride } from "@privaty/ui/recipes";
import ListFilter from "@lucide/svelte/icons/list-filter";
import type { FilterBarProps } from "./filter-bar/types.js";
import type { filterBarRecipe } from "./theme/recipes.js";

/** Every string the filter bar and the query state write by themselves. */
export interface FilterBarLabels {
  /** The name of the bar. */
  label: string;
  /** The label and the placeholder of the quick search, in the bar and outside it. */
  search: string;
  /** The name of the list of chips. */
  conditions: string;
  add: string;
  addTitle: string;
  editTitle: string;
  field: string;
  operator: string;
  value: string;
  apply: string;
  cancel: string;
  clear: string;
  /** What a chip says of a part of the filter that is no plain condition. */
  custom: string;
  true: string;
  false: string;
  missingValue: string;
  /** What the editor says of a value the engine refuses. It is handed the engine's issue. */
  issue: (issue: QueryIssue) => string;
  /** One text for each operator. */
  operators: Record<OperatorName, string>;
  /** Other texts for the operators of a date field. */
  operatorsForDates: Partial<Record<OperatorName, string>>;
}

/** The group as a config gives it: a few of the operators are enough. */
export type FilterBarLabelsGiven = Omit<FilterBarLabels, "operators"> & {
  operators: Partial<Record<OperatorName, string>>;
};

/** The labels this package adds to those of core. */
export interface QueryLabels {
  filterBar: FilterBarLabels;
}

/** The icons this package adds to those of core. */
export interface QueryIcons {
  /** The button that adds a condition. */
  filter: IconSource;
}

// The group and the icon are optional here: core's defaults hold nothing of this package's, and
// what reads them takes the package's own where the config says nothing.
declare module "@privaty/ui" {
  interface UiLabels {
    filterBar?: FilterBarLabelsGiven;
  }
  interface UiIcons {
    filter?: IconSource;
  }
  interface UiDefaults {
    FilterBar?: Pick<FilterBarProps, "editorLabelPlacement" | "size">;
  }
  interface UiRecipes {
    filterBar?: RecipeOverride<typeof filterBarRecipe>;
  }
}

/** The labels where no config says anything. */
export const filterBarLabels: FilterBarLabels = {
  label: "Filters",
  search: "Search",
  conditions: "Active filters",
  add: "Filter",
  addTitle: "Add filter",
  editTitle: "Edit filter",
  field: "Field",
  operator: "Condition",
  value: "Value",
  apply: "Apply",
  cancel: "Cancel",
  clear: "Clear filters",
  custom: "Custom filter",
  true: "Yes",
  false: "No",
  missingValue: "Enter a value",
  issue: () => "Not a valid value",
  operators: {
    eq: "is",
    ne: "is not",
    gt: "is more than",
    gte: "is at least",
    lt: "is less than",
    lte: "is at most",
    in: "is one of",
    notIn: "is none of",
    contains: "contains",
    startsWith: "starts with",
    endsWith: "ends with",
    like: "matches",
    ilike: "matches, ignoring case",
    isNull: "is empty",
    isNotNull: "is not empty",
  },
  operatorsForDates: {
    eq: "is on",
    ne: "is not on",
    gt: "is after",
    gte: "is on or after",
    lt: "is before",
    lte: "is on or before",
  },
};

/**
 * The labels of this package under a config: its own, with what the config says in their
 * place. Call it where a label is used, so the label follows a change of config.
 */
export function queryLabels(config: UiConfig): QueryLabels {
  // A project may set a few of the group, and a few of the operators: each is merged by key.
  const given = config.labels.filterBar;
  return {
    filterBar: {
      ...filterBarLabels,
      ...given,
      operators: { ...filterBarLabels.operators, ...given?.operators },
      operatorsForDates: { ...filterBarLabels.operatorsForDates, ...given?.operatorsForDates },
    },
  };
}

/** The icons of this package under a config, in the same way. */
export function queryIcons(config: UiConfig): QueryIcons {
  return { filter: config.icons.filter ?? ListFilter };
}
