import { defineRecipe } from "../../recipes/recipe.js";

// The controls a date or a time is typed into, in segments.

// The group of segments, where an input stands in a text control. The text between two
// segments may be a space, which a flex box would drop.
const segments = [
  "flex min-w-0 flex-1 cursor-text items-center self-stretch whitespace-pre tabular-nums outline-none",
  "[[data-disabled]>*>&]:cursor-not-allowed",
  // Below 16px, iOS zooms the page when something editable takes focus.
  "pointer-coarse:text-[max(1rem,var(--ui-control-font-size))]",
];

// A segment is editable, for the on-screen keyboard and the clipboard, and shows no caret and
// no selection: the one that has focus is marked as a whole.
const segment = [
  "relative rounded-[calc(var(--ui-radius-control)/2)] px-px caret-transparent outline-none selection:bg-transparent",
  "data-placeholder:text-ui-subtle",
  "focus:bg-ui-accent focus:text-ui-on-accent focus:data-placeholder:text-ui-on-accent",
  "forced-colors:focus:bg-[Highlight] forced-colors:focus:text-[HighlightText] forced-colors:focus:data-placeholder:text-[HighlightText]",
  // A finger has the height of the hit target to press.
  "pointer-coarse:after:absolute pointer-coarse:after:inset-x-0 pointer-coarse:after:top-1/2 pointer-coarse:after:h-ui-hit pointer-coarse:after:-translate-y-1/2",
];

const literal = "text-ui-muted select-none";

/** The sizes of a control that is typed in segments: the field's, with nothing added. */
export const segmentedSizes = { sm: "", md: "", lg: "" };

/** The parts of the box of such a control. A picker has them too, and adds its own. */
export const segmentedParts = {
  control: "",
  leading: "",
  input: segments,
  segment,
  literal,
  trailing: "",
  clear: "",
};

export const dateInputRecipe = defineRecipe("dateInput", {
  sizes: segmentedSizes,
  parts: segmentedParts,
});

export const timeInputRecipe = defineRecipe("timeInput", {
  sizes: segmentedSizes,
  parts: segmentedParts,
});
