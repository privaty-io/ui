import { defineRecipe } from "../../recipes/recipe.js";

// The calendar, and the controls that choose a date or a time.

// A row of the grid: seven days, and the week's number before them where it is shown. A cell
// is as wide as the token says, and narrower where the box is: the row never scrolls.
const row = [
  "grid grid-cols-[repeat(7,minmax(var(--ui-hit-target-min),var(--calendar-column,var(--calendar-cell))))]",
  "data-week-numbers:grid-cols-[repeat(8,minmax(var(--ui-hit-target-min),var(--calendar-column,var(--calendar-cell))))]",
];

// What is chosen by itself, a day or a month, with the keyboard on it or the pointer. In a
// week's row a day is only text, and the row is what is chosen: the hover is the row's.
const choosable = [
  "cursor-pointer rounded-ui-control outline-offset-(--ui-focus-offset) outline-ui-focus transition-colors duration-ui-fast select-none",
  "focus-visible:z-1 focus-visible:outline-(length:--ui-focus-width)",
  "[&[role=gridcell]]:not-aria-disabled:not-aria-selected:hover:bg-ui-hover",
  "aria-selected:bg-ui-accent aria-selected:text-ui-on-accent aria-selected:not-aria-disabled:hover:bg-ui-accent-hover",
  "aria-disabled:cursor-not-allowed aria-disabled:opacity-50",
  "forced-colors:aria-selected:bg-[Highlight] forced-colors:aria-selected:text-[HighlightText]",
  "forced-colors:aria-disabled:text-[GrayText] forced-colors:aria-disabled:opacity-100",
];

// The days between the ends of a range are a band, and the ends close it.
const band = [
  "data-in-range:aria-selected:rounded-none data-in-range:aria-selected:bg-ui-accent-soft data-in-range:aria-selected:text-ui-on-accent-soft",
  "data-in-range:aria-selected:not-aria-disabled:hover:bg-ui-accent-soft",
  "data-in-range:data-range-start:aria-selected:rounded-s-ui-control data-in-range:data-range-end:aria-selected:rounded-e-ui-control",
  "data-in-range:data-range-start:aria-selected:bg-ui-accent data-in-range:data-range-start:aria-selected:text-ui-on-accent",
  "data-in-range:data-range-end:aria-selected:bg-ui-accent data-in-range:data-range-end:aria-selected:text-ui-on-accent",
  // What the next pick would choose, from the end that is set to where the pointer is.
  "data-preview:not-aria-selected:rounded-none data-preview:not-aria-selected:bg-ui-selected",
  "forced-colors:data-in-range:aria-selected:bg-[Highlight] forced-colors:data-in-range:aria-selected:text-[HighlightText]",
  "forced-colors:data-preview:not-aria-selected:border-ui forced-colors:data-preview:not-aria-selected:border-[Highlight]",
];

export const calendarRecipe = defineRecipe("calendar", {
  // The ruler that says whether two months fit is laid over the root's top edge.
  base: "relative",
  sizes: {
    sm: "",
    md: "",
    lg: "",
  },
  parts: {
    control: [
      "flex w-fit max-w-full flex-col gap-2 text-ui-control text-ui-text",
      // A finger needs the hit target, whatever the size of the field.
      "[--calendar-cell:var(--ui-calendar-cell-size,var(--ui-control-height))]",
      "pointer-coarse:[--calendar-cell:max(var(--ui-hit-target),var(--ui-calendar-cell-size,var(--ui-control-height)))]",
      // On its own it is a box. In a picker's popup the popup is.
      "[[data-field]>&]:rounded-ui-surface [[data-field]>&]:border-ui [[data-field]>&]:border-ui-line [[data-field]>&]:p-2",
      "[[data-invalid]>&]:border-ui-critical-line [[data-readonly]>&]:border-dashed",
      "[[data-disabled]>&]:opacity-50",
      // In a sheet it is as wide as the sheet, and its columns share the width. A sheet is for
      // a finger, whatever the pointer says it is: the days are as tall as one needs.
      "data-fill:w-full data-fill:[--calendar-column:1fr] data-fill:[--calendar-row:100%]",
      "data-fill:[--calendar-cell:max(var(--ui-hit-target),var(--ui-calendar-cell-size,var(--ui-control-height)))]",
    ],
    header: "flex min-w-0 items-center",
    previous: "rtl:-scale-x-100",
    next: "rtl:-scale-x-100",
    // A select of the header has no box until the pointer is on it.
    monthSelect: [
      "w-auto gap-0.5 border-transparent bg-transparent px-1.5 font-ui-medium",
      "[:not([data-disabled],[data-invalid])>&]:hover:border-transparent [:not([data-disabled])>&]:hover:bg-ui-hover",
    ],
    yearSelect: [
      "w-auto gap-0.5 border-transparent bg-transparent px-1.5 font-ui-medium tabular-nums",
      "[:not([data-disabled],[data-invalid])>&]:hover:border-transparent [:not([data-disabled])>&]:hover:bg-ui-hover",
    ],
    months: "flex min-w-0 gap-4",
    month: "relative flex min-w-0 flex-col [[data-fill]>*>&]:flex-1",
    // The second month's name stands beside the selects, over its own grid.
    title: [
      "pointer-events-none absolute inset-x-0 bottom-full mb-2 flex h-ui-control items-center justify-center pe-(--ui-control-height) font-ui-medium",
      "data-hidden:sr-only",
    ],
    grid: "flex min-w-0 flex-col gap-(--ui-calendar-gap,0.125rem)",
    weekdays: [...row, "mb-(--ui-calendar-gap,0.125rem)"],
    weekday:
      "flex h-8 min-w-0 items-center justify-center overflow-hidden text-ui-xs font-ui-medium text-ui-muted",
    // In `week` mode the row is what is chosen.
    week: [
      ...row,
      "[&[role=option]]:cursor-pointer [&[role=option]]:rounded-ui-control [&[role=option]]:outline-offset-(--ui-focus-offset) [&[role=option]]:outline-ui-focus [&[role=option]]:transition-colors [&[role=option]]:duration-ui-fast [&[role=option]]:select-none",
      "[&[role=option]]:focus-visible:z-1 [&[role=option]]:focus-visible:outline-(length:--ui-focus-width)",
      "[&[role=option]]:not-aria-disabled:not-aria-selected:hover:bg-ui-hover",
      "aria-selected:bg-ui-accent aria-selected:text-ui-on-accent aria-selected:not-aria-disabled:hover:bg-ui-accent-hover",
      "aria-disabled:cursor-not-allowed aria-disabled:opacity-50",
      "forced-colors:aria-selected:bg-[Highlight] forced-colors:aria-selected:text-[HighlightText]",
      "forced-colors:aria-disabled:text-[GrayText] forced-colors:aria-disabled:opacity-100",
    ],
    // Three months to a row, in a grid as wide as one of days.
    row: "grid w-[var(--calendar-row,calc(var(--calendar-cell)*7))] max-w-full grid-cols-3 gap-(--ui-calendar-gap,0.125rem)",
    weekNumber:
      "flex min-w-0 items-center justify-center text-ui-xs text-ui-muted tabular-nums [[aria-selected=true]>&]:text-current",
    cell: [
      "relative flex h-(--calendar-cell) min-w-0 items-center justify-center tabular-nums",
      ...choosable,
      ...band,
      "[[role=option]:not([aria-selected=true])>&]:data-outside:text-ui-subtle",
      "[&[role=gridcell]]:data-outside:not-aria-selected:text-ui-subtle",
      // Today has a line around it, which forced colors keeps.
      "aria-[current=date]:rounded-ui-control aria-[current=date]:border-ui aria-[current=date]:border-ui-line-control aria-[current=date]:font-ui-strong",
      "[[aria-selected=true]>&]:aria-[current=date]:border-current aria-selected:aria-[current=date]:border-ui-on-accent",
      // A day of the other month that has a panel of its own is only shown.
      "data-twin:pointer-events-none data-twin:opacity-50",
    ],
  },
});
