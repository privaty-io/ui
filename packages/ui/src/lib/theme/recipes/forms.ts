import { defineRecipe } from "../../recipes/recipe.js";
import { hitBand, sizeScope } from "./foundations.js";

// The frame every form control has, the box of the ones that have a box, and the controls.
//
// A field's state is on its root (`data-label-placement`, `data-invalid`, `data-disabled`, …)
// and its parts are styled from there with a child selector, never with `group` or `in-`: a
// field can stand inside another field's control, and those would reach into it.

// A field's size also decides how tall its box is with a floating label.
const fieldSizeScope = {
  sm: [...sizeScope.sm, "[--ui-control-floating-height:var(--ui-control-floating-height-sm)]"],
  md: [...sizeScope.md, "[--ui-control-floating-height:var(--ui-control-floating-height-md)]"],
  lg: [...sizeScope.lg, "[--ui-control-floating-height:var(--ui-control-floating-height-lg)]"],
} as const;

// Where a placement puts the label of a control that has a box, or of a group.
const labelOnTop = [
  "grid-cols-[minmax(0,1fr)_auto] [grid-template-areas:'label_label'_'control_control'_'error_aside'_'description_aside']",
  "*:data-[ui='field.label']:mb-ui-field",
];
// Label and control are centered on each other, whichever is taller. Messages line up with
// the control, not with the label.
const labelAtStart = [
  "grid-cols-[var(--ui-field-label-width,auto)_minmax(0,1fr)_auto] [grid-template-areas:'label_control_control'_'._error_aside'_'._description_aside']",
  "*:data-[ui='field.label']:self-center *:data-[ui$='.control']:self-center",
];
const labelAtEnd = [
  "grid-cols-[minmax(0,1fr)_auto_auto] [grid-template-areas:'control_control_label'_'error_aside_.'_'description_aside_.']",
  "*:data-[ui='field.label']:self-center *:data-[ui$='.control']:self-center",
];
const labelHidden = [
  "grid-cols-[minmax(0,1fr)_auto] [grid-template-areas:'control_control'_'error_aside'_'description_aside']",
  "*:data-[ui='field.label']:sr-only",
];

/**
 * Label, marker, error and description, and where each placement puts them. The root is a grid
 * of named areas; a part that is absent leaves a row of no height, which is why the parts are
 * spaced with margins and not with a row gap. `aside` is a control's own part under its box, at
 * the end of the line (a counter).
 *
 * `variants` is the kind of control. An inline control (a checkbox, a switch) is small and its
 * label is the text beside it: the two meet on the label's first line, the messages stand
 * under the label's text, and the label is no wider than its text, so that a press beside it
 * does not toggle.
 */
export const fieldRecipe = defineRecipe("field", {
  // `content-start`: a field that is stretched (a row of fields of different heights) keeps its
  // parts together at the top.
  base: "grid min-w-0 content-start gap-x-2",
  sizes: fieldSizeScope,
  variants: {
    box: "",
    plain: "",
    inline: [
      "*:data-[ui='field.label']:justify-self-start *:data-[ui='field.label']:text-ui-control *:data-[ui='field.label']:leading-normal",
      "not-data-disabled:*:data-[ui='field.label']:text-ui-text",
    ],
  },
  placements: {
    top: {
      box: labelOnTop,
      plain: labelOnTop,
      inline: [
        "[grid-template-areas:'label'_'control'_'error'_'description']",
        "*:data-[ui='field.label']:mb-ui-field *:data-[ui$='.control']:justify-self-start",
      ],
    },
    start: {
      box: labelAtStart,
      plain: labelAtStart,
      // The label takes the room and the control stands at the end of the row, as in a list
      // of settings.
      inline:
        "grid-cols-[minmax(0,1fr)_auto] [grid-template-areas:'label_control'_'error_.'_'description_.']",
    },
    end: {
      box: labelAtEnd,
      plain: labelAtEnd,
      inline:
        "grid-cols-[auto_minmax(0,1fr)] [grid-template-areas:'control_label'_'._error'_'._description']",
    },
    // The label lies over the box, in the box's own area: small at the top edge, and in the
    // value's place while it rests. It rests unless the field says it is floated, focus is
    // inside, or the browser can tell by itself that there is text: an autofilled input, and a
    // probed control that is not showing its placeholder (it always has one, blank if need be).
    // That last pair is what keeps the label right before any script has run, and around an
    // input the field was told nothing about. A control that cannot show a placeholder never
    // matches, so the label never rests over one.
    floating: [
      "grid-cols-[minmax(0,1fr)_auto] [grid-template-areas:'control_control'_'error_aside'_'description_aside']",
      "*:data-[ui='field.label']:pointer-events-none *:data-[ui='field.label']:z-1 *:data-[ui='field.label']:self-start *:data-[ui='field.label']:justify-self-start *:data-[ui='field.label']:[grid-area:control]",
      "*:data-[ui='field.label']:mt-1 *:data-[ui='field.label']:ms-[calc(var(--ui-control-padding)+var(--ui-line-width))] *:data-[ui='field.label']:max-w-[calc(100%-2*(var(--ui-control-padding)+var(--ui-line-width)))] *:data-[ui='field.label']:truncate",
      "*:data-[ui='field.label']:text-ui-xs *:data-[ui='field.label']:transition-[translate,font-size,line-height,color] *:data-[ui='field.label']:duration-ui-fast",
      // After the icon, where the value starts.
      "data-icon:*:data-[ui='field.label']:ms-[calc(var(--ui-control-padding)+var(--ui-line-width)+var(--ui-control-icon)+var(--ui-control-gap))]",
      "[&:not([data-floated],:focus-within,:has(:autofill),:has([data-field-probe]:not(:placeholder-shown)))>[data-ui='field.label']]:translate-y-[calc((var(--ui-control-floating-height)-1lh)/2-0.25rem)]",
      "[&:not([data-floated],:focus-within,:has(:autofill),:has([data-field-probe]:not(:placeholder-shown)))>[data-ui='field.label']]:text-ui-control",
      "[&:not([data-floated],:focus-within,:has(:autofill),:has([data-field-probe]:not(:placeholder-shown)))>[data-ui='field.label']]:leading-[1.5]",
      "[&:not([data-disabled],[data-floated],:focus-within,:has(:autofill),:has([data-field-probe]:not(:placeholder-shown)))>[data-ui='field.label']]:text-ui-subtle",
      // A resting label lies where the placeholder is. Any depth: the control of a `Field` is
      // the consumer's markup.
      "[&:not([data-floated],:focus-within,:has(:autofill))_[data-field-probe]]:placeholder:text-transparent",
    ],
    hidden: {
      box: labelHidden,
      plain: labelHidden,
      inline: [
        "[grid-template-areas:'control'_'error'_'description']",
        "*:data-[ui='field.label']:sr-only *:data-[ui$='.control']:justify-self-start",
      ],
    },
  },
  parts: {
    label:
      "min-w-0 text-ui-sm text-ui-muted [grid-area:label] [[data-disabled]>&]:text-ui-disabled",
    marker: "ms-1 text-ui-xs",
    // Only the slot in the layout. The look of a box is the control recipe.
    control: "min-w-0 [grid-area:control]",
    error: "mt-ui-field text-ui-sm text-ui-on-critical-soft [grid-area:error]",
    description: "mt-ui-field text-ui-sm text-ui-muted [grid-area:description]",
  },
});

/**
 * The box of a box control. It hosts a floating label by being taller and keeping its content
 * below the label; a control inside it leaves its padding alone.
 */
export const controlRecipe = defineRecipe("control", {
  base: [
    "relative isolate flex h-ui-control w-full min-w-0 cursor-text items-center gap-ui-control px-ui-control",
    hitBand,
    "rounded-ui-control border-ui border-ui-line-control bg-ui-sunken text-ui-control text-ui-text",
    "outline-offset-(--ui-focus-offset) outline-ui-focus transition-colors duration-ui-fast",
    // The ring is the box's while the control has keyboard focus. A built-in button draws its own.
    "has-[:focus-visible:not([data-control-button])]:outline-(length:--ui-focus-width)",
    "[:not([data-disabled],[data-invalid])>&]:hover:border-ui-line-control-hover",
    "[[data-invalid]>&]:border-ui-critical-line",
    // Read-only is told by the border: forced colors does not paint the fill.
    "[[data-readonly]>&]:border-dashed [[data-readonly]>&]:bg-transparent",
    "[[data-disabled]>&]:cursor-not-allowed [[data-disabled]>&]:opacity-50",
    "[[data-label-placement=floating]>&]:h-ui-control-floating [[data-label-placement=floating]>&]:pt-[calc(var(--ui-control-floating-height)-var(--ui-control-height)+0.25rem)] [[data-label-placement=floating]>&]:pb-0.5",
  ],
  sizes: {
    sm: "",
    md: "",
    lg: "",
  },
  // With a floating label the box's content sits below its middle, by half the difference
  // between the padding over it and under it. What stays centered in the whole box (the icon, a
  // built-in button) is moved back up by that much.
  parts: {
    leading: [
      "flex shrink-0 items-center text-ui-muted",
      "[[data-label-placement=floating]>*>&]:data-icon:-translate-y-[calc((var(--ui-control-floating-height)-var(--ui-control-height)+0.125rem)/2)]",
    ],
    trailing: "flex shrink-0 items-center text-ui-muted",
    // The element that takes the text, in every control that is typed into.
    input: [
      "min-w-0 flex-1 self-stretch bg-transparent outline-none placeholder:text-ui-subtle disabled:cursor-not-allowed",
      // Below 16px, iOS zooms the page when the input takes focus.
      "pointer-coarse:text-[max(1rem,var(--ui-control-font-size))]",
      // The browser paints an autofilled input in a color of its own, as a patch inside the box.
      "autofill:shadow-[inset_0_0_0_100vmax_var(--ui-sunken)] autofill:[-webkit-text-fill-color:var(--ui-text)]",
    ],
    // The built-in buttons of a box: clear, reveal, steppers, a picker's button.
    button: [
      "-me-1 flex size-[calc(var(--ui-control-height)-0.5rem)] shrink-0 items-center justify-center rounded-ui-control text-ui-muted",
      "not-disabled:not-aria-disabled:hover:bg-ui-hover not-disabled:not-aria-disabled:hover:text-ui-text not-disabled:not-aria-disabled:active:bg-ui-active",
      "[[data-label-placement=floating]>*>&]:-translate-y-[calc((var(--ui-control-floating-height)-var(--ui-control-height)+0.125rem)/2)]",
    ],
  },
});

// A character count under the box, at the end of the line the messages start on.
const counterLook =
  "mt-ui-field text-ui-xs text-ui-muted tabular-nums [grid-area:aside] data-at-limit:text-ui-on-critical-soft";

export const fieldsetRecipe = defineRecipe("fieldset", {
  // A fieldset is no wider than its content by default, and does not shrink below it.
  base: "min-w-0 border-0 p-0",
  parts: {
    legend: "p-0 text-ui-sm font-ui-medium text-ui-text [fieldset:disabled>&]:text-ui-disabled",
    description: "mt-0.5 text-ui-sm text-ui-muted [fieldset:disabled>&]:text-ui-disabled",
    content: "mt-2 grid gap-(--ui-fieldset-gap,calc(var(--ui-field-gap)*3))",
  },
});

export const numberInputRecipe = defineRecipe("numberInput", {
  sizes: {
    sm: "",
    md: "",
    lg: "",
  },
  parts: {
    control: "",
    leading: "",
    // Digits of one width, so the numbers in a column of fields line up.
    input: "tabular-nums",
    trailing: "",
    // Two chevrons stacked at the end of the box, each half its height: under the smallest hit
    // area, which the field itself and the arrow keys make up for. With a coarse pointer, a
    // minus and a plus side by side, far enough apart for a full hit area each.
    // A stepper at a limit only says it is disabled, which forced colors would not show: it
    // names the system's own color for that.
    steppers: [
      "-me-(--ui-control-padding) flex w-6 shrink-0 flex-col self-stretch border-s border-ui-line",
      // The box is padded for a floating label. The steppers are as tall as the box all the same.
      "[[data-label-placement=floating]>*>&]:-mt-[calc(var(--ui-control-floating-height)-var(--ui-control-height)+0.25rem)] [[data-label-placement=floating]>*>&]:-mb-0.5",
      "[&_[data-coarse]]:hidden [&_[data-fine]]:size-3.5",
      // The gap keeps the two hit areas apart, whatever the size of the buttons.
      "pointer-coarse:me-0 pointer-coarse:w-auto pointer-coarse:flex-row-reverse pointer-coarse:items-center pointer-coarse:gap-[calc(var(--ui-hit-target)-var(--ui-control-height)+0.5rem)] pointer-coarse:border-s-0",
      "pointer-coarse:[&_[data-coarse]]:block pointer-coarse:[&_[data-fine]]:hidden",
    ],
    increment: [
      "me-0 size-auto w-full flex-1 rounded-none rounded-se-[calc(var(--ui-radius-control)-var(--ui-line-width))] after:hidden aria-disabled:text-ui-disabled forced-colors:aria-disabled:text-[GrayText]",
      "pointer-coarse:size-[calc(var(--ui-control-height)-0.5rem)] pointer-coarse:flex-none pointer-coarse:rounded-ui-control pointer-coarse:after:block",
    ],
    decrement: [
      "me-0 size-auto w-full flex-1 rounded-none rounded-ee-[calc(var(--ui-radius-control)-var(--ui-line-width))] border-t border-ui-line after:hidden aria-disabled:text-ui-disabled forced-colors:aria-disabled:text-[GrayText]",
      "pointer-coarse:size-[calc(var(--ui-control-height)-0.5rem)] pointer-coarse:flex-none pointer-coarse:rounded-ui-control pointer-coarse:border-t-0 pointer-coarse:after:block",
    ],
  },
});

export const searchInputRecipe = defineRecipe("searchInput", {
  sizes: {
    sm: "",
    md: "",
    lg: "",
  },
  parts: {
    control: "",
    // The icon and the spinner that takes its place lie in the same cell, so nothing shifts.
    leading: "grid place-items-center *:col-start-1 *:row-start-1 data-spinning:*:first:invisible",
    spinner: "flex",
    input: "",
    trailing: "",
    clear: "",
  },
});

export const passwordInputRecipe = defineRecipe("passwordInput", {
  sizes: {
    sm: "",
    md: "",
    lg: "",
  },
  parts: {
    control: "",
    leading: "",
    // The browser's own reveal button would stand beside the library's.
    input: "[&::-ms-reveal]:hidden",
    reveal: "",
  },
});

export const textareaRecipe = defineRecipe("textarea", {
  // Beside the box, the label stands at the first line of text, not at the middle of the box.
  base: [
    "data-[label-placement=start]:*:data-[ui='field.label']:self-start data-[label-placement=start]:*:data-[ui='field.label']:pt-[calc((var(--ui-control-height)-1lh)/2)]",
    "data-[label-placement=end]:*:data-[ui='field.label']:self-start data-[label-placement=end]:*:data-[ui='field.label']:pt-[calc((var(--ui-control-height)-1lh)/2)]",
  ],
  sizes: {
    sm: "",
    md: "",
    lg: "",
  },
  parts: {
    // As tall as its text. The padding is the textarea's, so its scrollbar is at the box's edge,
    // and so is the rounding that keeps it in the corners: a box that clipped would cut its band.
    control: "h-auto items-stretch p-0 [[data-label-placement=floating]>&]:h-auto",
    // One row is exactly as tall as an input: the padding is what a line leaves of that height.
    // Under a floating label it is what an input's text has around it there. `rows` and
    // `maxRows` reach the textarea as `--textarea-rows` and `--textarea-max-rows`.
    input: [
      "resize-none overflow-y-auto rounded-[calc(var(--ui-radius-control)-var(--ui-line-width))] field-sizing-content",
      "[--textarea-pad:calc((var(--ui-control-height)-1lh)/2-var(--ui-line-width))] [[data-label-placement=floating]>*>&]:[--textarea-pad:calc((var(--ui-control-height)-1lh)/2-var(--ui-line-width)-0.1875rem)]",
      "px-ui-control py-(--textarea-pad) min-h-[calc(var(--textarea-rows)*1lh+2*var(--textarea-pad))] max-h-[calc(var(--textarea-max-rows)*1lh+2*var(--textarea-pad))]",
    ],
    counter: counterLook,
  },
});

export const textInputRecipe = defineRecipe("textInput", {
  sizes: {
    sm: "",
    md: "",
    lg: "",
  },
  parts: {
    control: "",
    leading: "",
    input: "",
    trailing: "",
    clear: "",
    counter: counterLook,
  },
});
