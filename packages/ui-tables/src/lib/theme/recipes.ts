import { defineRecipe } from "@privaty/ui/recipes";

// The recipe of the table. Every class is written out in full: Tailwind finds them by reading
// this file as text, through `theme.css`.
//
// A table reads its own tokens with core's as the fallback, and the three that give a cell its
// room fall back on tokens a density scope sets: that is how density reaches a table.

// The room of a cell. Its height is the least a row is tall: a cell's `height` is a minimum.
const room =
  "h-(--ui-table-row-min-height,var(--ui-control-height)) px-(--ui-table-cell-padding-x,var(--ui-control-padding)) py-(--ui-table-cell-padding-y,var(--ui-field-gap)) align-middle";

const lineColor = "border-(--ui-table-border-color,var(--ui-line))";

// A cell of a column with a width clips at its edge what does not clip itself.
const aligned = "text-start data-clip:overflow-hidden data-[align=end]:text-end";

// A pinned column stays at its edge while the others scroll under it: the component writes how
// far from the edge, and the cell's fill has to be opaque. The column at the boundary draws a
// line toward the columns that scroll.
//
// In a container narrower than the compact width the pins give way, in CSS and so at first
// paint: of the columns pinned to the start the first alone stays, and none at the end.
const pinned = [
  "data-pin:sticky data-pin:z-1",
  "data-[pin=start]:data-pin-edge:border-e-ui data-[pin=end]:data-pin-edge:border-s-ui",
  "@max-ui-compact:data-[pin=end]:static @max-ui-compact:data-[pin=end]:data-pin-edge:border-s-0",
  "@max-ui-compact:data-[pin=start]:not-data-pin-lead:static @max-ui-compact:data-[pin=start]:not-data-pin-lead:border-e-0 @max-ui-compact:data-pin-lead:border-e-ui",
];

const headerLook = [
  room,
  lineColor,
  "border-b-ui bg-(--ui-table-header-surface,var(--ui-sunken)) font-ui-medium whitespace-nowrap text-ui-muted",
];

// A ring inside the edge: the frame clips what is drawn outside a cell at the table's edge.
const ringInside =
  "outline-offset-[calc(var(--ui-focus-width)*-1)] outline-ui-focus focus-visible:outline-(length:--ui-focus-width)";

export const tableRecipe = defineRecipe("table", {
  base: [
    // As tall as its container where that has a height, as a flex child too, and as tall as its
    // rows where it has none. The frame is the root's, so the scrollbars are inside it.
    "flex h-full min-h-0 w-full min-w-0 flex-col overflow-clip",
    "rounded-(--ui-table-radius,var(--ui-radius-surface)) border-ui",
    lineColor,
    "bg-(--ui-table-row-surface,var(--ui-surface)) text-ui-text",
  ],
  parts: {
    // The room under the last row is the scroller's, in the fill of a row. It is the container
    // the pins are released by, and no scrollbar keeps room it does not use: a header would
    // end short of it.
    scroll:
      "@container flex flex-1 flex-col overflow-x-auto bg-(--ui-table-row-surface,var(--ui-surface)) [scrollbar-gutter:auto]",
    // Borders are apart: a collapsed border does not travel with a cell that sticks. With a
    // summary the table takes the height that is left, and a row of its own takes it up.
    table:
      "min-w-full flex-none border-separate border-spacing-0 text-ui-control has-[>tfoot]:grow",
    head: "sticky top-0 z-2",
    body: "",
    foot: "sticky bottom-0 z-2",
    groupRow: "",
    headerRow: "",
    groupHeader: [...headerLook, "text-start", ...pinned],
    // It stays in view for as long as one of its columns is: clear of what is pinned to the
    // start by as much as a cell's text is clear of its edge. A block, for an inline box does
    // not stick inside a table cell.
    groupLabel:
      "sticky start-[calc(var(--ui-table-pinned-start,0px)+var(--ui-table-cell-padding-x,var(--ui-control-padding)))] block w-fit max-w-full",
    header: [...headerLook, aligned, "data-sort:p-0", ...pinned],
    toggleHeader: [...headerLook, "w-px"],
    actionsHeader: [...headerLook, "w-px text-end"],
    // The control fills its header, which gives up its own room for it: the whole cell is what
    // is pressed, and under a finger it is as tall as a hit target. The same part is a plain
    // box in the header of a column that is sorted and is no control.
    sort: [
      "flex min-h-(--ui-table-row-min-height,var(--ui-control-height)) w-full min-w-0 items-center gap-1 px-(--ui-table-cell-padding-x,var(--ui-control-padding)) py-(--ui-table-cell-padding-y,var(--ui-field-gap))",
      "font-ui-medium whitespace-nowrap text-ui-muted [[aria-sort]>&]:text-ui-text [[data-align=end]>&]:justify-end",
      "[button&]:cursor-pointer [button&]:hover:text-ui-text [button&]:pointer-coarse:min-h-ui-hit",
      ringInside,
    ],
    // Dimmed until the header is under the pointer or holds the focus, unless the column is
    // the one the rows are sorted by.
    sortIcon:
      "shrink-0 opacity-0 transition-opacity duration-ui-fast [[aria-sort]>*>&]:opacity-100 [button:focus-visible>&]:opacity-60 [button:hover>&]:opacity-60",
    // A row's states are painted on its cells, as a tint over their fill: a cell that is pinned
    // has to stay opaque. A project that sets the hover fill gets it as it is, and no tint: a
    // color is no image, so the image falls away.
    row: [
      "hover:*:bg-(--ui-table-row-hover-surface,var(--ui-table-row-surface,var(--ui-surface)))",
      "hover:*:bg-[image:var(--ui-table-row-hover-surface,linear-gradient(var(--ui-hover),var(--ui-hover)))]",
    ],
    cell: [
      room,
      lineColor,
      aligned,
      // The line is above a row, and the first row has the header's: nothing doubles where the
      // last row meets the summary or the frame.
      "border-t-ui bg-(--ui-table-row-surface,var(--ui-surface)) font-ui-normal whitespace-nowrap [tr:first-child>&]:border-t-0 [th&]:font-ui-medium",
      ...pinned,
    ],
    toggleCell: [
      lineColor,
      "w-px border-t-ui bg-(--ui-table-row-surface,var(--ui-surface)) p-0 text-center align-middle",
    ],
    toggle: [
      "inline-flex cursor-pointer items-center justify-center text-ui-muted hover:text-ui-text",
      ringInside,
    ],
    actions: [
      lineColor,
      "w-px border-t-ui bg-(--ui-table-row-surface,var(--ui-surface)) px-(--ui-table-cell-padding-x,var(--ui-control-padding)) py-0 text-end align-middle whitespace-nowrap",
    ],
    detailRow: "",
    detail: [lineColor, "border-t-ui bg-(--ui-table-row-surface,var(--ui-surface)) p-0"],
    messageRow: "",
    empty: "bg-(--ui-table-row-surface,var(--ui-surface)) p-0",
    summary: [
      room,
      lineColor,
      aligned,
      "border-t-ui bg-(--ui-table-header-surface,var(--ui-sunken)) font-ui-medium whitespace-nowrap",
      ...pinned,
    ],
    pagination: [
      lineColor,
      "flex flex-none flex-wrap items-center justify-between gap-ui-control border-t-ui px-(--ui-table-cell-padding-x,var(--ui-control-padding)) py-ui-gutter",
    ],
    rowSummary: "m-0 text-ui-sm text-ui-muted",
  },
});
