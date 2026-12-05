// The skin of every component in this package. Restyling the library is an edit to the files in
// theme/recipes and to theme.css, and nothing else. A recipe goes in the file of its family.
//
// Every class is written out in full, with no interpolation: Tailwind finds classes by reading
// those files as text, in the library's build and in every project that uses it. recipes.test.ts
// fails on a class that is assembled at run time.
//
// How to read an entry:
// - Hover and pressed styles are gated with `not-disabled:not-aria-disabled:`, never `enabled:`.
//   A recipe can land on an anchor, where `:enabled` never matches, and `aria-disabled` is how a
//   loading button and a disabled link are marked.
// - A component token is read with its default as the fallback: `rounded-(--ui-tile-radius,…)`.
//   The exception is a token that an axis assigns (a badge's colors come from its tone): the
//   axis entry declares it on the root, and an instance overrides it with `style` or `class`.
// - Every box that marks a boundary has a border, transparent where the look has none: forced
//   colors drops backgrounds and shadows and keeps borders.

export * from "./recipes/actions.js";
export * from "./recipes/choices.js";
export * from "./recipes/date-fields.js";
export * from "./recipes/dates.js";
export * from "./recipes/feedback.js";
export * from "./recipes/toasts.js";
export * from "./recipes/forms.js";
export * from "./recipes/foundations.js";
export * from "./recipes/lists.js";
export * from "./recipes/menus.js";
export * from "./recipes/modals.js";
export * from "./recipes/overlays.js";
export * from "./recipes/pickers.js";
export * from "./recipes/segments.js";
export * from "./recipes/status.js";
export * from "./recipes/surfaces.js";
