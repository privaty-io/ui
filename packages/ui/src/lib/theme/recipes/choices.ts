import { defineRecipe } from "../../recipes/recipe.js";

// The controls that are chosen and not typed into: a checkbox, a switch, and the groups of
// checkboxes and of radios. Each is a native input with a mark drawn beside it.

// The control part of an inline control: one line of the label tall, so that the mark drawn in
// it sits on the label's first line. It holds the native input, which is the hit area.
const inlineControl = "relative flex h-lh items-center text-ui-control leading-normal";

// The native input of an inline control: invisible, centered on the drawn mark, and never
// smaller than the smallest hit area.
const inlineInput = [
  "absolute top-1/2 left-1/2 m-0 size-full min-h-ui-hit-min min-w-ui-hit-min -translate-1/2 cursor-pointer appearance-none opacity-0",
  "pointer-coarse:min-h-ui-hit pointer-coarse:min-w-ui-hit",
  "disabled:cursor-not-allowed aria-disabled:cursor-not-allowed data-readonly:cursor-default",
];

// A drawn mark is styled from the native input before it, which carries every state: `:checked`,
// `:disabled`, `:focus-visible`, and `data-indeterminate`, `data-invalid` and `data-readonly`
// for what the element has no state of its own for. Read-only is told by a dashed border and no
// fill, as on a box. A fill that says "on" names a system color under forced colors, in a class
// that selects as narrowly as the one that sets the fill: a broader one loses to it, and the
// browser then paints the fill it was given as the page's background.
export const checkboxRecipe = defineRecipe("checkbox", {
  sizes: {
    sm: "",
    md: "",
    lg: "",
  },
  parts: {
    control: inlineControl,
    input: inlineInput,
    box: [
      "pointer-events-none flex size-(--ui-checkbox-size,var(--ui-control-icon)) shrink-0 items-center justify-center",
      "rounded-(--ui-checkbox-radius,calc(var(--ui-radius-control)*0.667)) border-ui border-ui-line-control bg-ui-sunken text-ui-on-accent",
      "outline-offset-(--ui-focus-offset) outline-ui-focus transition-colors duration-ui-fast",
      "[input:focus-visible+&]:outline-(length:--ui-focus-width)",
      "[input:not(:disabled,[aria-disabled=true],[data-readonly],[data-invalid],:checked,[data-indeterminate]):hover+&]:border-ui-line-control-hover",
      "[div:hover>input:not(:disabled,[aria-disabled=true],[data-readonly],[data-invalid],:checked,[data-indeterminate])+&]:border-ui-line-control-hover",
      "[input:is(:checked,[data-indeterminate]):not([data-readonly])+&]:bg-ui-accent",
      "[input:is(:checked,[data-indeterminate]):not([data-readonly],[data-invalid])+&]:border-ui-accent",
      "[input[data-invalid]+&]:border-ui-critical-line",
      "[input[data-readonly]+&]:border-dashed [input[data-readonly]+&]:bg-transparent [input[data-readonly]+&]:text-ui-text",
      "[input:disabled+&]:opacity-50 [input[aria-disabled=true]+&]:opacity-50",
      "forced-colors:[input:is(:checked,[data-indeterminate]):not([data-readonly])+&]:bg-[Highlight] forced-colors:[input:is(:checked,[data-indeterminate]):not([data-readonly])+&]:text-[HighlightText]",
    ],
    // The check mark, or the dash of the mixed state. It is always there and shows with the state.
    indicator:
      "size-[calc(100%-0.125rem)] opacity-0 [stroke-width:3] [input:is(:checked,[data-indeterminate])+*>&]:opacity-100",
  },
});

export const switchRecipe = defineRecipe("switch", {
  sizes: {
    sm: "",
    md: "",
    lg: "",
  },
  parts: {
    control: inlineControl,
    input: inlineInput,
    // On and off are told by where the thumb is. The thumb has a border of its own, which is
    // what forced colors draws of it.
    track: [
      "[--switch-height:var(--ui-switch-height,calc(var(--ui-control-icon)+0.25rem))] [--switch-gap:var(--ui-switch-thumb-gap,0.125rem)]",
      "pointer-events-none relative block h-(--switch-height) w-(--ui-switch-width,calc(var(--ui-control-icon)*2+0.25rem)) shrink-0",
      "rounded-ui-pill border-ui border-ui-line-control bg-ui-sunken",
      "outline-offset-(--ui-focus-offset) outline-ui-focus transition-colors duration-ui-normal",
      "[input:focus-visible+&]:outline-(length:--ui-focus-width)",
      "[input:not(:disabled,[aria-disabled=true],[data-readonly],[data-invalid],:checked):hover+&]:border-ui-line-control-hover",
      "[input:checked:not([data-readonly])+&]:bg-ui-accent [input:checked:not([data-readonly],[data-invalid])+&]:border-ui-accent",
      "[input[data-invalid]+&]:border-ui-critical-line",
      "[input[data-readonly]+&]:border-dashed [input[data-readonly]+&]:bg-transparent",
      "[input:disabled+&]:opacity-50",
      "forced-colors:[input:checked:not([data-readonly])+&]:bg-[Highlight]",
    ],
    thumb: [
      "absolute top-1/2 start-(--switch-gap) flex size-[calc(var(--switch-height)-2*var(--ui-line-width)-2*var(--switch-gap))] -translate-y-1/2 items-center justify-center",
      "rounded-ui-pill border border-transparent bg-ui-muted text-ui-sunken",
      "transition-[inset-inline-start,background-color] duration-ui-normal ease-ui-out",
      "[input:checked+*>&]:start-[calc(100%-var(--switch-height)+2*var(--ui-line-width)+var(--switch-gap))]",
      "[input:checked:not([data-readonly])+*>&]:bg-ui-on-accent [input:checked:not([data-readonly])+*>&]:text-ui-accent",
    ],
    // A spinner a little smaller than the thumb it turns in.
    spinner:
      "flex [--ui-control-icon:calc(var(--switch-height)-2*var(--ui-line-width)-2*var(--switch-gap)-0.25rem)]",
  },
});

// The list of a group of choices. `--choice-direction` and `--choice-wrap` come from the
// group's orientation, and its own groups of options flow the same way under their label.
const choiceList =
  "flex [flex-direction:var(--choice-direction)] [flex-wrap:var(--choice-wrap)] gap-x-4";
// Beside a group, the label stands at the first option, on that option's line.
const choiceLabelBeside = [
  "data-[label-placement=start]:*:data-[ui='field.label']:self-start data-[label-placement=start]:*:data-[ui='field.label']:leading-[calc(var(--ui-control-font-size)*1.5)]",
  "data-[label-placement=end]:*:data-[ui='field.label']:self-start data-[label-placement=end]:*:data-[ui='field.label']:leading-[calc(var(--ui-control-font-size)*1.5)]",
];
const choiceOrientations = {
  vertical: "[--choice-direction:column] [--choice-wrap:nowrap]",
  horizontal: "[--choice-direction:row] [--choice-wrap:wrap]",
} as const;
// One option: the mark, then its icon, label and description. The whole of it is the hit area:
// the label lays a band of its own behind everything in the row (`choiceParts.itemLabel`), and
// what is no part of the label lets a press through to it.
// The drawn mark (`data-choice-mark`) and the native input share the first cell, centered on
// the first line of the label; `--choice-mark` is the mark's size, which the item declares.
const choiceItem = [
  "relative isolate grid min-w-0 cursor-pointer grid-cols-[auto_auto_minmax(0,1fr)] text-ui-control leading-normal text-ui-text",
  "pointer-coarse:min-h-ui-hit pointer-coarse:content-center",
  "has-[input:disabled]:cursor-not-allowed has-[input:disabled]:text-ui-disabled has-[input[aria-disabled=true]]:cursor-not-allowed has-[input[aria-disabled=true]]:text-ui-disabled",
  // Forced colors dims an option for no state: it is told to.
  "forced-colors:has-[input:disabled]:text-[GrayText] forced-colors:has-[input[aria-disabled=true]]:text-[GrayText]",
  "has-[input[data-readonly]]:cursor-default",
  "*:data-choice-mark:col-start-1 *:data-choice-mark:row-start-1 *:data-choice-mark:me-2 *:data-choice-mark:mt-[calc((1lh-var(--choice-mark))/2)] *:data-choice-mark:self-start",
];
const choiceParts = {
  groupLabel: "w-full text-ui-sm text-ui-muted",
  input:
    "col-start-1 row-start-1 m-0 mt-[calc((1lh-var(--choice-mark))/2)] size-(--choice-mark) cursor-[inherit] appearance-none self-start opacity-0",
  itemIcon: "pointer-events-none col-start-2 row-start-1 me-1.5 self-center text-ui-muted",
  itemLabel: "col-start-3 row-start-1 min-w-0 before:absolute before:inset-0 before:-z-1",
  itemDescription: "pointer-events-none col-start-3 row-start-2 min-w-0 text-ui-sm text-ui-muted",
} as const;

export const checkboxGroupRecipe = defineRecipe("checkboxGroup", {
  base: choiceLabelBeside,
  sizes: {
    sm: "",
    md: "",
    lg: "",
  },
  orientations: choiceOrientations,
  parts: {
    control: [choiceList, "gap-y-(--ui-checkbox-group-gap,0.5rem)"],
    ...choiceParts,
    group: [choiceList, "w-full gap-y-(--ui-checkbox-group-gap,0.5rem)"],
    item: [...choiceItem, "[--choice-mark:var(--ui-checkbox-size,var(--ui-control-icon))]"],
  },
});

export const radioGroupRecipe = defineRecipe("radioGroup", {
  base: choiceLabelBeside,
  sizes: {
    sm: "",
    md: "",
    lg: "",
  },
  orientations: choiceOrientations,
  parts: {
    control: [choiceList, "gap-y-(--ui-radio-group-gap,0.5rem)"],
    ...choiceParts,
    group: [choiceList, "w-full gap-y-(--ui-radio-group-gap,0.5rem)"],
    item: [...choiceItem, "[--choice-mark:var(--ui-radio-size,var(--ui-control-icon))]"],
    radio: [
      "pointer-events-none flex size-(--ui-radio-size,var(--ui-control-icon)) shrink-0 items-center justify-center",
      "rounded-ui-pill border-ui border-ui-line-control bg-ui-sunken text-ui-on-accent",
      "outline-offset-(--ui-focus-offset) outline-ui-focus transition-colors duration-ui-fast",
      "[input:focus-visible+&]:outline-(length:--ui-focus-width)",
      "[div:hover>input:not(:disabled,[aria-disabled=true],[data-readonly],[data-invalid],:checked)+&]:border-ui-line-control-hover",
      "[input:checked:not([data-readonly])+&]:bg-ui-accent [input:checked:not([data-readonly],[data-invalid])+&]:border-ui-accent",
      "[input[data-invalid]+&]:border-ui-critical-line",
      "[input[data-readonly]+&]:border-dashed [input[data-readonly]+&]:bg-transparent [input[data-readonly]+&]:text-ui-text",
      "[input:disabled+&]:opacity-50 [input[aria-disabled=true]+&]:opacity-50",
      "forced-colors:[input:checked:not([data-readonly])+&]:bg-[Highlight] forced-colors:[input:checked:not([data-readonly])+&]:text-[HighlightText]",
    ],
    // The dot of the chosen option: a fill, so forced colors gets a system color to paint,
    // and another one where the radio around it has no fill.
    indicator:
      "size-[calc(100%*3/8)] rounded-ui-pill bg-current opacity-0 [input:checked+*>&]:opacity-100 forced-colors:bg-[HighlightText] forced-colors:[input[data-readonly]+*>&]:bg-[CanvasText]",
  },
});
