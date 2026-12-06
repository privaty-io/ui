import { defineRecipe } from "../../recipes/recipe.js";

// What other recipes are built from: the icon, and what everything pressable shares.

// The edge marks of something that scrolls: a fade on each edge that has content beyond it, on
// an element that has `data-shadows` and the `data-overflow-…` marks of
// `scroll-area/edges.ts`. A mask takes no room and cannot be pressed.
export const edgeFades = [
  "data-shadows:[mask-image:linear-gradient(to_bottom,transparent,black_var(--ui-scroll-area-fade-top,0px),black_calc(100%-var(--ui-scroll-area-fade-bottom,0px)),transparent),linear-gradient(to_right,transparent,black_var(--ui-scroll-area-fade-left,0px),black_calc(100%-var(--ui-scroll-area-fade-right,0px)),transparent)]",
  "data-shadows:[mask-composite:intersect]",
  "data-overflow-top:[--ui-scroll-area-fade-top:var(--ui-scroll-area-shadow-size,1.5rem)] data-overflow-bottom:[--ui-scroll-area-fade-bottom:var(--ui-scroll-area-shadow-size,1.5rem)]",
  "data-overflow-left:[--ui-scroll-area-fade-left:var(--ui-scroll-area-shadow-size,1.5rem)] data-overflow-right:[--ui-scroll-area-fade-right:var(--ui-scroll-area-shadow-size,1.5rem)]",
];

// The hit area of a box under a finger: as tall as the hit target where the box is lower, and
// behind what the box holds, so that a press on the text is still a press on the text. The box
// says `relative isolate`: "behind" then stays inside it. A press on the band is one on the box.
export const hitBand =
  "pointer-coarse:before:absolute pointer-coarse:before:inset-x-0 pointer-coarse:before:-z-1 pointer-coarse:before:inset-y-[min(0px,calc((100%-var(--ui-hit-target))/2))]";
// The same for a part that fills its box with `after:absolute after:inset-0`.
export const hitBandOver =
  "pointer-coarse:after:inset-y-[min(0px,calc((100%-var(--ui-hit-target))/2))]";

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

export const truncateRecipe = defineRecipe("truncate", {
  base: [
    // One line. With `data-lines` it is several, and the component sets how many.
    "block max-w-full min-w-0 overflow-hidden text-ellipsis whitespace-nowrap",
    "data-[lines]:[display:-webkit-box] data-[lines]:whitespace-normal data-[lines]:wrap-anywhere data-[lines]:[-webkit-box-orient:vertical]",
    // Opened by a tap: every line, wrapped.
    "data-[expanded]:whitespace-normal data-[expanded]:wrap-anywhere",
    // The ring is drawn inside the edge: a cell or a row around the text would clip it.
    "outline-offset-[calc(var(--ui-focus-width)*-1)] outline-ui-focus focus-visible:outline-(length:--ui-focus-width)",
  ],
});
