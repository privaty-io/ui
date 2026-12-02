import { defineRecipe } from "../../recipes/recipe.js";

// What other recipes are built from: the icon, and what everything pressable shares.

// Points the current-size tokens at one size, for a component that was given a `size`. Everything
// inside it reads the unsuffixed tokens, so no part has to know the size.
export const sizeScope = {
  sm: [
    "[--ui-control-height:var(--ui-control-height-sm)] [--ui-control-padding:var(--ui-control-padding-sm)]",
    "[--ui-control-font-size:var(--ui-control-font-size-sm)] [--ui-control-icon:var(--ui-control-icon-sm)]",
  ],
  md: [
    "[--ui-control-height:var(--ui-control-height-md)] [--ui-control-padding:var(--ui-control-padding-md)]",
    "[--ui-control-font-size:var(--ui-control-font-size-md)] [--ui-control-icon:var(--ui-control-icon-md)]",
  ],
  lg: [
    "[--ui-control-height:var(--ui-control-height-lg)] [--ui-control-padding:var(--ui-control-padding-lg)]",
    "[--ui-control-font-size:var(--ui-control-font-size-lg)] [--ui-control-icon:var(--ui-control-icon-lg)]",
  ],
} as const;

export const iconRecipe = defineRecipe("icon", {
  base: "size-ui-icon shrink-0 [stroke-width:var(--ui-icon-stroke,2)]",
  sizes: {
    sm: "size-ui-icon-sm",
    md: "size-ui-icon-md",
    lg: "size-ui-icon-lg",
  },
});

/** Shared by everything that is pressed: the pointer, the focus ring, and the hit area. */
export const pressableRecipe = defineRecipe("pressable", {
  base: [
    "relative cursor-pointer outline-offset-(--ui-focus-offset) outline-ui-focus transition-colors duration-ui-fast",
    "focus-visible:outline-(length:--ui-focus-width)",
    "disabled:cursor-not-allowed aria-disabled:cursor-not-allowed",
    // The hit area: at least the minimum target, larger than the element where it has to be.
    "after:absolute after:top-1/2 after:left-1/2 after:size-full after:min-h-ui-hit-min after:min-w-ui-hit-min after:-translate-1/2",
    "pointer-coarse:after:min-h-ui-hit pointer-coarse:after:min-w-ui-hit",
  ],
});
