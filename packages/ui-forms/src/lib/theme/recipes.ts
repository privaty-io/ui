import { defineRecipe } from "@privaty/ui/recipes";

// The recipes of the forms package. Every class is written out in full: Tailwind finds them by
// reading this file as text, through `theme.css`.

export const formRecipe = defineRecipe("form", {
  // One column with one gap, which is a fieldset's unless the project sets the form's own. A
  // button that stands in the column itself keeps its width: a field fills the row, a button
  // does not.
  base: "grid min-w-0 gap-(--ui-form-gap,var(--ui-fieldset-gap,calc(var(--ui-field-gap)*3))) [&>button]:justify-self-start",
});

export const formErrorRecipe = defineRecipe("formError", {
  parts: {
    list: "m-0 grid list-disc gap-1 ps-5",
    message: "min-w-0 wrap-anywhere",
  },
});
