import { defineRecipe } from "../recipes/recipe.js";

// The skin of every component in this package. Restyling the library is an edit to this file and
// to theme.css, and nothing else. The class strings are static so Tailwind finds them by
// scanning.

export const iconRecipe = defineRecipe("icon", {
  base: "size-ui-icon shrink-0 [stroke-width:var(--ui-icon-stroke,2)]",
  sizes: {
    sm: "size-ui-icon-sm",
    md: "size-ui-icon-md",
    lg: "size-ui-icon-lg",
  },
});
