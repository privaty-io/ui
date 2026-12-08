import { defineRecipe } from "../../recipes/recipe.js";

// Everything that opens above the page. A surface in the top layer is a `popover` element, and
// the browser gives one a border, a padding, a margin and a place of its own: each recipe that
// lands on one sets all four.
//
// A surface is mounted with `data-state="open"` and leaves with `data-state="closed"`. The way
// in is the starting style, the way out the closed state, and both are transitions: the
// presence engine waits for whatever is still running.

/** The raised surface that is anchored to something: a popover, a menu, the list of a chooser. */
export const popupRecipe = defineRecipe("popup", {
  base: [
    "fixed inset-auto m-0 overflow-visible border-ui border-ui-line bg-ui-raised text-ui-text shadow-ui-popup outline-none",
    "rounded-ui-popup text-ui-control",
    // It fades, and comes a few pixels from the side it is attached to.
    "transition-[opacity,translate] duration-ui-normal ease-ui-out starting:opacity-0",
    "data-[state=closed]:opacity-0 data-[state=closed]:ease-ui-in",
    "data-[placement^=bottom]:starting:-translate-y-1 data-[placement^=top]:starting:translate-y-1",
    "data-[placement^=right]:starting:-translate-x-1 data-[placement^=left]:starting:translate-x-1",
  ],
});

export const popoverRecipe = defineRecipe("popover", {
  base: "flex-col gap-2",
  presentations: {
    // No larger than the room beside its anchor: the body scrolls.
    popover: [
      "p-(--ui-popover-padding,var(--ui-popup-padding)) open:flex",
      "rounded-(--ui-popover-radius,var(--ui-radius-popup))",
      "w-max max-w-[min(var(--ui-popover-max-width,24rem),var(--ui-available-width,100vw))] max-h-(--ui-available-height,100vh)",
    ],
    // A plain container in the body of a sheet, which does the scrolling.
    sheet: "flex",
  },
  parts: {
    title: "text-ui-sm font-ui-medium text-ui-text",
    // What scrolls clips, and a control that fills the body has its focus ring outside its box.
    // The body reaches into the panel's padding by the room a ring takes, and pads it back.
    body: [
      "min-h-0 overflow-auto",
      "-m-[calc(var(--ui-focus-width)+var(--ui-focus-offset))] p-[calc(var(--ui-focus-width)+var(--ui-focus-offset))]",
    ],
  },
});

/** Not the popup's surface on purpose: a hint is a different thing from a panel to work in. */
export const tooltipRecipe = defineRecipe("tooltip", {
  base: [
    "fixed inset-auto m-0 overflow-visible border-ui border-transparent bg-ui-inverse text-ui-on-inverse shadow-ui-popup",
    "rounded-ui-control px-2 py-1 text-ui-sm",
    "w-max max-w-[min(var(--ui-tooltip-max-width,16rem),var(--ui-available-width,100vw))]",
    "transition-opacity duration-ui-fast ease-ui-out starting:opacity-0 data-[state=closed]:opacity-0",
  ],
});
