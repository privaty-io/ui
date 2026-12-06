import { defineRecipe } from "../../recipes/recipe.js";
import { hitBandOver } from "./foundations.js";

// Lists of things to choose from, and the choosers that open one.
//
// A chooser's popup is written inside its field, so the rows are in the field's size scope, and
// the field's state reaches them. Focus is never on a row: the row the keyboard is on is marked
// `data-active`, and the list says with `data-keyboard` that a key put it there.

/** A row in a list: an option of a chooser, an item of a menu. */
export const itemRecipe = defineRecipe("item", {
  base: [
    // A row of one line is as tall as the token says: its padding leaves the line room in it.
    "flex min-h-(--ui-item-height) cursor-default items-center gap-ui-control px-ui-item py-0.5 select-none",
    "rounded-ui-control border-ui border-transparent text-ui-control text-ui-text",
    // A finger needs more than a pointer does: on a coarse pointer, and in a sheet.
    "pointer-coarse:min-h-ui-hit data-roomy:min-h-ui-hit",
    // The row the keyboard is on, which a pointer that moves over a row makes it as well. A
    // fill alone is too faint to find by: a row that a key went to has the ring.
    "data-active:bg-ui-hover",
    "outline-offset-[calc(var(--ui-focus-width)*-1)] outline-ui-focus [[data-keyboard]_&]:data-active:outline-(length:--ui-focus-width)",
    "aria-disabled:cursor-not-allowed aria-disabled:opacity-50",
    // Forced colors paints no fill, and dims nothing that is only said to be disabled.
    "forced-colors:data-active:border-[Highlight] forced-colors:aria-disabled:text-[GrayText] forced-colors:aria-disabled:opacity-100",
  ],
  sizes: {
    sm: "[--ui-item-height:var(--ui-item-height-sm)] [--ui-control-font-size:var(--ui-control-font-size-sm)] [--ui-control-icon:var(--ui-control-icon-sm)]",
    md: "[--ui-item-height:var(--ui-item-height-md)] [--ui-control-font-size:var(--ui-control-font-size-md)] [--ui-control-icon:var(--ui-control-icon-md)]",
    lg: "[--ui-item-height:var(--ui-item-height-lg)] [--ui-control-font-size:var(--ui-control-font-size-lg)] [--ui-control-icon:var(--ui-control-icon-lg)]",
  },
  parts: {
    // The mark of a row that is chosen. It keeps its room on every row, so the labels line up.
    indicator: "flex size-ui-icon shrink-0 items-center justify-center",
    icon: "text-ui-muted",
    // What a search matched is marked in it.
    label:
      "min-w-0 wrap-break-word [&>mark]:bg-transparent [&>mark]:font-ui-strong [&>mark]:text-current",
    description: "min-w-0 text-ui-xs wrap-break-word text-ui-muted",
    trailing: "ms-auto shrink-0 ps-2 text-ui-xs text-ui-muted",
  },
});

// What stays centered in the whole box when a floating label pushes the value down.
const centeredInBox =
  "[[data-label-placement=floating]>*>&]:-translate-y-[calc((var(--ui-control-floating-height)-var(--ui-control-height)+0.125rem)/2)]";

// Under a floating label a tag is lower by what it would reach into the label's line with.
const tagsUnderLabel =
  "[[data-label-placement=floating]>*>&_[data-ui=tag]]:h-[calc(var(--ui-control-height)-0.75rem)]";

// The rows of the list follow the size of the field.
export const rowSizes = {
  sm: "[--ui-item-height:var(--ui-item-height-sm)]",
  md: "[--ui-item-height:var(--ui-item-height-md)]",
  lg: "[--ui-item-height:var(--ui-item-height-lg)]",
};

// The box of a chooser: its trigger is pressed wherever the box is.
const chooserBox = "relative cursor-pointer [[data-readonly]>&]:cursor-default";
const chooserChevron = ["pointer-events-none shrink-0 text-ui-muted", centeredInBox];

// The list of a chooser, which is the same in every one of them. The lengths a project can
// set are named for the chooser, so each recipe writes those parts itself.
const chooserList = {
  searchBox: "",
  search: "",
  searchClear: "",
  group: "",
  groupLabel: "px-ui-item pt-2 pb-1 text-ui-xs font-ui-medium text-ui-muted",
  loading: [
    "mx-1 mb-1 flex min-h-(--ui-item-height) flex-none items-center gap-ui-control px-ui-item text-ui-muted",
    "data-sheet:mx-0 data-sheet:px-0",
  ],
  empty: "m-1 flex-none px-ui-item py-1 text-ui-muted data-sheet:mx-0 data-sheet:px-0",
  footer: "flex flex-none flex-wrap items-center gap-2 border-t border-ui-line p-1",
  clearAction: "",
};

// In a sheet the sheet's body scrolls, and the rows line up with its heading.
export const listInSheet =
  "data-sheet:-mx-(--ui-item-padding) data-sheet:max-h-none data-sheet:flex-none data-sheet:overflow-visible data-sheet:p-0";
export const listScrolls =
  "min-h-0 flex-1 scroll-py-1 overflow-auto overscroll-contain p-1 outline-none empty:hidden";

export const selectRecipe = defineRecipe("select", {
  sizes: rowSizes,
  parts: {
    control: chooserBox,
    trigger: [
      "flex min-w-0 flex-1 cursor-[inherit] items-center gap-ui-control self-stretch bg-transparent text-start outline-none select-none",
      // Its hit area is the whole box: a press anywhere on the box opens the list.
      "after:absolute after:inset-0",
      hitBandOver,
      // Without a search field it is no button, and nothing dims it by itself.
      "forced-colors:aria-disabled:text-[GrayText]",
    ],
    leading: "",
    value: "flex min-w-0 flex-1 items-center gap-ui-control data-placeholder:text-ui-subtle",
    clear: "",
    chevron: chooserChevron,
    // No larger than the room beside the box: the list scrolls.
    popup: [
      "flex-col p-0 open:flex",
      "w-max max-w-[min(var(--ui-select-popup-max-width,24rem),var(--ui-available-width,100vw))] max-h-(--ui-available-height,100vh)",
    ],
    listbox: [
      listScrolls,
      // About eight rows, and half of the next to say that there are more.
      "max-h-[var(--ui-select-popup-max-height,calc(var(--ui-item-height)*8.5+0.5rem))]",
      listInSheet,
    ],
    option: "px-(--ui-select-option-padding,var(--ui-item-padding))",
    optionCheck: "",
    ...chooserList,
  },
});

export const multiSelectRecipe = defineRecipe("multiSelect", {
  sizes: rowSizes,
  parts: {
    control: chooserBox,
    // It fills the box, and what the box shows stands over it: the tags are beside it, since
    // each holds a button. While nothing is chosen it holds the placeholder, in the line.
    trigger: [
      "flex min-w-0 flex-1 cursor-[inherit] items-center self-stretch bg-transparent text-start outline-none select-none",
      "after:absolute after:inset-0 data-filled:absolute data-filled:inset-0",
      hitBandOver,
      "forced-colors:aria-disabled:text-[GrayText]",
    ],
    leading: "",
    placeholder: "flex min-w-0 flex-1 items-center text-ui-subtle",
    // One line. A tag that is not shown is out of the line, and still has its width to be
    // measured by. The first is the one that is cut off when it is alone and too wide. A press
    // on a tag is a press on the trigger under it; only its button takes one.
    tags: [
      "pointer-events-none relative flex min-w-0 flex-1 items-center gap-1 overflow-hidden [--ui-tag-max-width:var(--ui-multi-select-tag-max-width,12rem)]",
      "[&_button]:pointer-events-auto",
      "[&>[data-ui=tag]]:shrink-0 [&>[data-ui=tag]:first-child]:min-w-0 [&>[data-ui=tag]:first-child]:shrink",
      "[&>[data-hidden]]:invisible [&>[data-hidden]]:absolute",
      tagsUnderLabel,
      "[[data-label-placement=floating]>*>&]:self-end",
    ],
    overflow:
      "shrink-0 text-ui-xs text-ui-muted tabular-nums data-sizer:invisible data-sizer:absolute",
    clear: "",
    chevron: chooserChevron,
    popup: [
      "flex-col p-0 open:flex",
      "w-max max-w-[min(var(--ui-multi-select-popup-max-width,24rem),var(--ui-available-width,100vw))] max-h-(--ui-available-height,100vh)",
    ],
    listbox: [
      listScrolls,
      "max-h-[var(--ui-multi-select-popup-max-height,calc(var(--ui-item-height)*8.5+0.5rem))]",
      listInSheet,
    ],
    option: "",
    // A box on every row, as a checkbox has: checked is told by the fill and by the mark.
    optionCheck: [
      "rounded-(--ui-checkbox-radius,calc(var(--ui-radius-control)*0.667)) border-ui border-ui-line-control bg-ui-sunken text-ui-on-accent [stroke-width:3] [&>svg]:size-[calc(100%-0.125rem)]",
      "data-checked:border-ui-accent data-checked:bg-ui-accent",
      "forced-colors:data-checked:bg-[Highlight] forced-colors:data-checked:text-[HighlightText]",
    ],
    ...chooserList,
  },
});

// Tags that are typed. The box grows with them: they are what the user is editing, so none
// is hidden behind a count. Each line is as tall as a tag, and one line is as tall as an input.
export const tagsInputRecipe = defineRecipe("tagsInput", {
  // Beside the box, the label stands at its first line, not at the middle of the box.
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
    control:
      "h-auto min-h-(--ui-control-height) items-start [[data-label-placement=floating]>&]:h-auto [[data-label-placement=floating]>&]:min-h-(--ui-control-floating-height)",
    // What stands beside the tags is at their first line.
    leading:
      "h-[calc(var(--ui-control-height)-2*var(--ui-line-width))] [[data-label-placement=floating]>*>&]:h-[calc(var(--ui-control-height)-0.5rem)]",
    trailing:
      "h-[calc(var(--ui-control-height)-2*var(--ui-line-width))] [[data-label-placement=floating]>*>&]:h-[calc(var(--ui-control-height)-0.5rem)]",
    content: [
      "flex min-w-0 flex-1 flex-wrap items-center gap-(--ui-tags-input-gap,0.25rem)",
      "py-[calc(0.25rem-var(--ui-line-width))] [[data-label-placement=floating]>*>&]:pt-1 [[data-label-placement=floating]>*>&]:pb-0",
      tagsUnderLabel,
    ],
    // No box of its own: the tags and the input are in one line, and wrap together.
    // The ring is the tag's while focus is on its button: it says what a key will remove.
    tags: [
      "contents *:flex *:max-w-full *:min-w-0",
      "[&_[data-ui=tag]]:outline-offset-1 [&_[data-ui=tag]]:outline-ui-focus [&_[data-ui=tag]:has(:focus-visible)]:outline-(length:--ui-focus-width)",
      "[&_[data-ui='tag.remove']:focus-visible]:outline-none",
    ],
    // It takes what is left of its line, and goes to the next when that is too little to type in.
    input:
      "h-[calc(var(--ui-control-height)-0.5rem)] max-w-full min-w-(--ui-tags-input-min-input-width,6rem) flex-[1_0_var(--ui-tags-input-min-input-width,6rem)] self-auto [[data-label-placement=floating]>*>*>&]:h-[calc(var(--ui-control-height)-0.75rem)]",
    clear:
      "mt-[calc(0.25rem-var(--ui-line-width))] self-start [[data-label-placement=floating]>*>&]:mt-0",
  },
});

export const comboboxRecipe = defineRecipe("combobox", {
  sizes: rowSizes,
  parts: {
    control: "",
    leading: "",
    input: "",
    clear: "",
    // A button, unlike the chevron of a select: it is what opens the full list for a pointer.
    chevron: "",
    popup: [
      "flex-col p-0 open:flex",
      "w-max max-w-[min(var(--ui-combobox-popup-max-width,24rem),var(--ui-available-width,100vw))] max-h-(--ui-available-height,100vh)",
    ],
    listbox: [
      listScrolls,
      "max-h-[var(--ui-combobox-popup-max-height,calc(var(--ui-item-height)*8.5+0.5rem))]",
      listInSheet,
    ],
    option: "",
    optionCheck: "",
    ...chooserList,
  },
});
