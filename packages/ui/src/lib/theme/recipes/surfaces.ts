import { defineRecipe } from "../../recipes/recipe.js";

// The page's panes and what divides and scrolls them.

export const canvasRecipe = defineRecipe("canvas", {
  base: "grid min-h-0 min-w-0 grid-cols-1 gap-ui-gutter bg-ui-canvas p-(--ui-canvas-padding,var(--ui-gutter))",
});

export const tileRecipe = defineRecipe("tile", {
  base: "min-w-0 p-ui-tile text-ui-text data-flush:overflow-clip data-flush:p-0",
  variants: {
    surface: [
      "rounded-(--ui-tile-radius,var(--ui-radius-surface)) border-ui border-ui-line bg-ui-surface transition-colors duration-ui-normal",
      // Two quiet cues, on the border only: the tile the keyboard is in, and a tile the pointer
      // can do something in.
      "focus-within:border-ui-line-hover",
      // The elements `Tab` stops at. internal/focusable.ts has the same list for script.
      "has-[:is(a[href],button,input,select,textarea,summary,[tabindex]):not(:disabled,[tabindex='-1'])]:hover:border-ui-line-hover",
    ],
    inset:
      "rounded-ui-control border-ui border-transparent bg-ui-sunken p-[var(--ui-tile-inset-padding,calc(var(--ui-tile-padding)-0.125rem))]",
  },
  parts: {
    // A header in a flush tile brings the tile's padding itself, and a hairline under it.
    header:
      "[[data-flush]>&]:mb-0 [[data-flush]>&]:border-b-ui [[data-flush]>&]:border-ui-line-strong [[data-flush]>&]:p-ui-tile",
  },
});

export const tileHeaderRecipe = defineRecipe("tileHeader", {
  base: "mb-ui-tile grid grid-cols-[minmax(0,1fr)_auto] grid-rows-[minmax(var(--ui-control-height-sm),auto)] items-center gap-x-ui-control",
  parts: {
    title: "truncate text-ui-sm font-ui-medium text-ui-text",
    description: "col-span-2 text-ui-sm text-ui-muted",
    actions: "col-start-2 row-start-1 flex shrink-0 items-center gap-1",
  },
});

export const dividerRecipe = defineRecipe("divider", {
  // A border and not a background: forced colors keeps borders.
  base: [
    "shrink-0 border-(--ui-divider-color,var(--ui-line-strong))",
    "data-labelled:flex data-labelled:items-center data-labelled:gap-2 data-labelled:border-0",
  ],
  orientations: {
    horizontal: "w-full border-t-ui",
    vertical: "self-stretch border-l-ui",
  },
  parts: {
    line: "min-w-4 flex-1 border-t-ui border-(--ui-divider-color,var(--ui-line-strong))",
    label: "text-ui-xs whitespace-nowrap text-ui-subtle",
  },
});

export const scrollAreaRecipe = defineRecipe("scrollArea", {
  base: [
    "min-h-0 min-w-0 scrollbar-thin [scrollbar-color:var(--ui-scroll-area-thumb,var(--ui-line-control))_transparent]",
    "hover:[scrollbar-color:var(--ui-scroll-area-thumb-hover,var(--ui-line-control-hover))_transparent]",
    // The ring is drawn inside the edge, where nothing around the area can clip it.
    "outline-offset-[calc(var(--ui-focus-width)*-1)] outline-ui-focus focus-visible:outline-(length:--ui-focus-width)",
    // The edge marks: a fade on each edge that has content beyond it. A mask takes no room and
    // cannot be pressed.
    "data-shadows:[mask-image:linear-gradient(to_bottom,transparent,black_var(--ui-scroll-area-fade-top,0px),black_calc(100%-var(--ui-scroll-area-fade-bottom,0px)),transparent),linear-gradient(to_right,transparent,black_var(--ui-scroll-area-fade-left,0px),black_calc(100%-var(--ui-scroll-area-fade-right,0px)),transparent)]",
    "data-shadows:[mask-composite:intersect]",
    "data-overflow-top:[--ui-scroll-area-fade-top:var(--ui-scroll-area-shadow-size,1.5rem)] data-overflow-bottom:[--ui-scroll-area-fade-bottom:var(--ui-scroll-area-shadow-size,1.5rem)]",
    "data-overflow-left:[--ui-scroll-area-fade-left:var(--ui-scroll-area-shadow-size,1.5rem)] data-overflow-right:[--ui-scroll-area-fade-right:var(--ui-scroll-area-shadow-size,1.5rem)]",
  ],
  // The room a scrollbar takes is kept on the scrolling axis, so content does not jump when it
  // starts to overflow.
  orientations: {
    vertical: "overflow-x-hidden overflow-y-auto [scrollbar-gutter:stable]",
    horizontal: "overflow-x-scroll overflow-y-hidden",
    both: "overflow-x-scroll overflow-y-auto [scrollbar-gutter:stable]",
  },
});
