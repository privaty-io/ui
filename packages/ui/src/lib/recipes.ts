// The entry `@privaty/ui/recipes`: what a component that is no part of this package gets its
// classes with, in a sibling package or in a project. It defines a recipe under a name, and
// asks for its classes through `useRecipe`, which adds what the project's config says under
// that name (`recipes.<name>`) and the instance's own classes. The name is typed by adding it
// to `UiRecipes`, by declaration merging:
//
//   declare module "@privaty/ui" {
//     interface UiRecipes {
//       form?: RecipeOverride<typeof formRecipe>;
//     }
//   }
//
// Every class of a recipe is written out in full, in a file the project's Tailwind reads.

export {
  defineRecipe,
  type Recipe,
  type RecipeAxis,
  type RecipeClasses,
  type RecipeDefinition,
  type RecipeOverride,
} from "./recipes/recipe.js";
export { useRecipe, type RecipeClassNames } from "./recipes/use-recipe.js";
// What such a component shares with core's own: the pointer, the focus ring and the hit area of
// everything that is pressed, and the classes that point the current-size tokens at one size,
// for the `sizes` of a recipe whose component takes a `size`.
export { pressableRecipe, sizeScope } from "./theme/recipes/foundations.js";
// The default props of such a component, from `defaults.<Name>` of the config. The name is typed
// by adding it to `UiDefaults`, in the same way.
export { useDefaults } from "./config/use-defaults.js";
