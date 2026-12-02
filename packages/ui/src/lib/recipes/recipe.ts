// A recipe is the skin of one component as data: the classes of its root for every value of
// every axis, and the classes of each named part. Components read recipes; a project changes
// them through `recipes` in its config.

/** A class list in a recipe. Static strings, so Tailwind finds them by scanning the source. */
export type RecipeClasses = string | readonly string[];

const replaced = Symbol("privaty-ui.replaced");

/** A class list that replaces the library's classes for its key instead of adding to them. */
export interface ReplacedClasses {
  readonly [replaced]: true;
  readonly classes: RecipeClasses;
}

/**
 * Marks a recipe value in config as replacing the library's classes for that key:
 * `recipes: { badge: { base: replace("inline-flex px-2") } }`.
 */
export function replace(classes: RecipeClasses): ReplacedClasses {
  return { [replaced]: true, classes };
}

export function isReplaced(value: unknown): value is ReplacedClasses {
  return typeof value === "object" && value !== null && replaced in value;
}

/** One entry per value of an axis. A tone may instead hold one entry per variant. */
export type RecipeAxis = Record<string, RecipeClasses | Record<string, RecipeClasses>>;

/**
 * The shape every recipe has. Apart from `base` and `parts`, each key is an axis: the plural of
 * a prop's name (`sizes`, `variants`, `tones`, `orientations`, `sides`), keyed by its values.
 */
export interface Recipe {
  /** Classes the root always has. */
  base?: RecipeClasses;
  /** One entry per named part other than the root, by the part's camelCase name. */
  parts?: Record<string, RecipeClasses>;
  sizes?: RecipeAxis;
  variants?: RecipeAxis;
  tones?: RecipeAxis;
  orientations?: RecipeAxis;
  presentations?: RecipeAxis;
  placements?: RecipeAxis;
  sides?: RecipeAxis;
}

/** A recipe of the library, with the name a project overrides it by. */
export type RecipeDefinition<R extends Recipe = Recipe> = R & { readonly name: string };

/** Gives a recipe the name it has in `recipes` in config. */
export function defineRecipe<const R extends Recipe>(name: string, recipe: R): RecipeDefinition<R> {
  return { ...recipe, name };
}

type OverrideClasses = RecipeClasses | ReplacedClasses;
type OverrideEntry = OverrideClasses | Record<string, OverrideClasses>;
type Axis = Exclude<keyof Recipe, "base" | "parts">;

/**
 * What a project may give for a recipe in config: classes for any of its keys, each optionally
 * wrapped in `replace`, and new values on its axes. Parts cannot be added.
 */
export type RecipeOverride<R extends Recipe = Recipe> = {
  base?: OverrideClasses;
  parts?: { [Part in keyof NonNullable<R["parts"]>]?: OverrideClasses };
} & {
  [A in Axis]?: { [Value in keyof NonNullable<R[A]>]?: OverrideEntry } & Record<
    string,
    OverrideEntry
  >;
};
