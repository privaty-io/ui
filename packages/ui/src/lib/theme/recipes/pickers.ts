import { defineRecipe } from "../../recipes/recipe.js";
import { segmentedParts, segmentedSizes } from "./date-fields.js";
import { listInSheet, listScrolls, rowSizes } from "./lists.js";

// The pickers: a control that is typed in segments, with a button at its end that opens a
// popup to choose in. The popup is written inside the field, so what is in it has the field's
// size and tokens.

// Beside the box the popup is a panel around its content, no larger than the room there is.
const popup = [
  "flex-col gap-2 overflow-auto p-2 open:flex",
  "w-max max-w-(--ui-available-width,100vw) max-h-(--ui-available-height,100vh)",
];

const pickerParts = {
  ...segmentedParts,
  button: "",
  popup,
  footer: "flex flex-none flex-wrap items-center gap-2 border-t border-ui-line pt-2",
  today: "",
  clearAction: "",
};

export const datePickerRecipe = defineRecipe("datePicker", {
  sizes: segmentedSizes,
  parts: pickerParts,
});

export const monthPickerRecipe = defineRecipe("monthPicker", {
  sizes: segmentedSizes,
  parts: pickerParts,
});

export const weekPickerRecipe = defineRecipe("weekPicker", {
  sizes: segmentedSizes,
  parts: pickerParts,
});

// Two dates in one box. Where the box is too narrow for both on one line, the end goes under
// the start and the box grows: it never scrolls sideways.
const dateInRange = [
  "flex h-[calc(var(--ui-control-height)-2*var(--ui-line-width))] cursor-text items-center whitespace-pre tabular-nums outline-none",
  "[[data-label-placement=floating]>*>*>&]:h-[calc(var(--ui-control-height)-0.75rem)]",
  "[[data-disabled]>*>*>&]:cursor-not-allowed",
];

export const dateRangePickerRecipe = defineRecipe("dateRangePicker", {
  sizes: segmentedSizes,
  parts: {
    ...segmentedParts,
    control:
      "h-auto min-h-(--ui-control-height) [[data-label-placement=floating]>&]:h-auto [[data-label-placement=floating]>&]:min-h-(--ui-control-floating-height)",
    input: [
      "flex min-w-0 flex-1 cursor-text flex-wrap items-center gap-x-1.5 outline-none",
      // Below 16px, iOS zooms the page when something editable takes focus.
      "pointer-coarse:text-[max(1rem,var(--ui-control-font-size))]",
    ],
    start: dateInRange,
    separator: "text-ui-muted select-none",
    end: dateInRange,
    button: "",
    popup,
    // Beside the calendar, on its leading side. In a sheet a row over it, which scrolls.
    presets: [
      "flex flex-none flex-col gap-0.5 border-e border-ui-line pe-2",
      "data-sheet:-mx-ui-modal data-sheet:flex-row data-sheet:overflow-x-auto data-sheet:border-e-0 data-sheet:px-ui-modal data-sheet:pb-2",
    ],
    preset: [
      "cursor-pointer text-start whitespace-nowrap outline-offset-[calc(var(--ui-focus-width)*-1)] outline-ui-focus focus-visible:outline-(length:--ui-focus-width)",
      "not-disabled:hover:bg-ui-hover disabled:cursor-not-allowed disabled:opacity-50",
      "aria-[current=true]:bg-ui-selected aria-[current=true]:font-ui-medium",
      "forced-colors:aria-[current=true]:border-[Highlight] forced-colors:disabled:text-[GrayText] forced-colors:disabled:opacity-100",
    ],
    footer: "flex flex-none flex-wrap items-center gap-2 border-t border-ui-line pt-2",
    clearAction: "",
  },
});

// A list of times in the popup, as a `Select` has a list of options. Focus is on its rows.
export const timePickerRecipe = defineRecipe("timePicker", {
  sizes: rowSizes,
  parts: {
    ...segmentedParts,
    button: "",
    // No larger than the room beside the box: the list scrolls.
    popup: [
      "flex-col p-0 open:flex",
      "w-max max-w-(--ui-available-width,100vw) max-h-(--ui-available-height,100vh)",
    ],
    listbox: [
      listScrolls,
      // About eight rows, and half of the next to say that there are more.
      "max-h-[var(--ui-time-picker-popup-max-height,calc(var(--ui-item-height)*8.5+0.5rem))]",
      listInSheet,
    ],
    // The browser's own ring is never shown: the row's is, on the one a key led to.
    option: "cursor-pointer tabular-nums outline-0",
    optionCheck: "",
    footer: "",
    clearAction: "",
  },
});
