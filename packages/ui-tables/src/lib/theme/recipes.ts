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

// The two columns a table adds itself stand at its edges: the toggles at the start always,
// the actions at the end except in a narrow container. Each draws the boundary where no
// column is pinned beside it.
const sides = [
  "data-side:sticky data-side:z-1",
  "data-[side=toggle]:start-0 data-[side=toggle]:data-pin-edge:border-e-ui",
  "data-[side=actions]:end-0 data-[side=actions]:data-pin-edge:border-s-ui",
  "@max-ui-compact:data-[side=actions]:static @max-ui-compact:data-[side=actions]:data-pin-edge:border-s-0",
];

// While a row is edited in a narrow container, no column pinned to the start stays, so that
// the controls have room to scroll past, and the actions of that row stay at the end: its Save
// and its Cancel are in reach wherever the table stands.
const pinnedEditing =
  "@max-ui-compact:[table[data-editing]>*>tr>&[data-pin=start]]:static @max-ui-compact:[table[data-editing]>*>tr>&[data-pin=start]]:border-e-0";
const actionsEditing =
  "@max-ui-compact:[tr[data-editing]>&[data-side=actions]]:sticky @max-ui-compact:[tr[data-editing]>&[data-side=actions]]:data-pin-edge:border-s-ui";

// As wide as its toggle, which is a square of the row's least height.
const toggleWidth = "w-(--ui-table-toggle-room) min-w-(--ui-table-toggle-room)";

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
    //
    // Something in it is as tall as the table was when it was last measured, and takes no room.
    // WebKit works out a query container while rows that have just come are not laid out yet,
    // whenever something else in the page changed with them: the scroller would hold nothing
    // for that moment, and stand at its top ever after.
    scroll: [
      "@container flex flex-1 flex-col overflow-x-auto bg-(--ui-table-row-surface,var(--ui-surface)) [scrollbar-gutter:auto]",
      "relative before:pointer-events-none before:invisible before:absolute before:start-0 before:top-0 before:h-(--ui-table-held-height,0px) before:w-px",
    ],
    // Borders are apart: a collapsed border does not travel with a cell that sticks. With a
    // summary the table takes the height that is left, and a row of its own takes it up.
    // The room of a toggle is written here, where the pinned columns beside it can read it:
    // under a finger it is a hit target.
    table: [
      "min-w-full flex-none border-separate border-spacing-0 text-ui-control has-[>tfoot]:grow",
      "[--ui-table-toggle-room:var(--ui-control-height)] pointer-coarse:[--ui-table-toggle-room:var(--ui-hit-target)]",
    ],
    head: "sticky top-0 z-2",
    body: "",
    foot: "sticky bottom-0 z-2",
    groupRow: "",
    headerRow: "",
    groupHeader: [...headerLook, "text-start", ...pinned, pinnedEditing, ...sides],
    // It stays in view for as long as one of its columns is: clear of what is pinned to the
    // start by as much as a cell's text is clear of its edge. A block, for an inline box does
    // not stick inside a table cell.
    groupLabel:
      "sticky start-[calc(var(--ui-table-pinned-start,0px)+var(--ui-table-cell-padding-x,var(--ui-control-padding)))] block w-fit max-w-full",
    header: [...headerLook, aligned, "data-sort:p-0", ...pinned, pinnedEditing],
    // The label of a required column with its marker: the label gives where there is no room.
    headerLabel: "flex min-w-0 items-baseline [[data-align=end]>&]:justify-end",
    toggleHeader: [
      lineColor,
      "border-b-ui bg-(--ui-table-header-surface,var(--ui-sunken)) p-0",
      toggleWidth,
      ...sides,
    ],
    // With the Add action in it the header gives up its room above and below, as the actions
    // of a row do, and is as tall as a hit target under a finger.
    actionsHeader: [
      ...headerLook,
      "w-px text-end data-adds:py-0 data-adds:pointer-coarse:h-ui-hit",
      ...sides,
    ],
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
      // The row that is edited has its own fill, under the pointer too.
      "data-editing:*:bg-(--ui-table-editor-surface,var(--ui-table-row-surface,var(--ui-surface))) data-editing:hover:*:bg-(--ui-table-editor-surface,var(--ui-table-row-surface,var(--ui-surface)))",
      "data-editing:*:bg-[image:var(--ui-table-editor-surface,linear-gradient(var(--ui-selected),var(--ui-selected)))] data-editing:hover:*:bg-[image:var(--ui-table-editor-surface,linear-gradient(var(--ui-selected),var(--ui-selected)))]",
    ],
    cell: [
      room,
      lineColor,
      aligned,
      // The line is above a row, and the first row has the header's: nothing doubles where the
      // last row meets the summary or the frame.
      "border-t-ui bg-(--ui-table-row-surface,var(--ui-surface)) font-ui-normal whitespace-nowrap [tr:first-child>&]:border-t-0 [th&]:font-ui-medium",
      // A cell with a control in it. The controls of a row stand at one height whatever is
      // said under one of them, nothing clips the ring of a control, and what a field says
      // under its control wraps in the column's width and adds nothing to it.
      "data-editor:align-top data-editor:whitespace-normal data-editor:data-clip:overflow-visible",
      // A control is as wide as its cell and asks for no width of its own: in a column
      // without a width it would be as narrow as the column's header.
      "data-editor:min-w-(--ui-table-editor-min-width,8rem)",
      // Where the controls of a row show no label they are as tall as a row, and the cell
      // gives up its room above and below: the row is as tall as the ones around it.
      "data-flush:py-0",
      // A control without a box (a checkbox) stands level with the middle of the boxes beside
      // it: its field is as tall as one, and what it holds is centered in that.
      "[&[data-editor]>[data-field]]:min-h-(--ui-control-floating-height) [&[data-editor]>[data-field]]:content-center [&[data-flush]>[data-field]]:min-h-(--ui-control-height)",
      "[&[data-editor]>*>[data-ui='field.error']]:w-0 [&[data-editor]>*>[data-ui='field.error']]:min-w-full [&[data-editor]>*>[data-ui='field.description']]:w-0 [&[data-editor]>*>[data-ui='field.description']]:min-w-full",
      ...pinned,
      pinnedEditing,
    ],
    toggleCell: [
      lineColor,
      "border-t-ui bg-(--ui-table-row-surface,var(--ui-surface)) p-0 align-middle [tr:first-child>&]:border-t-0",
      toggleWidth,
      ...sides,
    ],
    // It fills its cell, as the sort control fills its header. The chevron points at the row
    // and turns down to the detail while that is open.
    toggle: [
      "flex min-h-(--ui-table-row-min-height,var(--ui-control-height)) w-full cursor-pointer items-center justify-center text-ui-muted hover:text-ui-text pointer-coarse:min-h-ui-hit",
      "*:transition-transform *:duration-ui-fast motion-reduce:*:transition-none rtl:*:rotate-180 aria-expanded:*:rotate-90",
      ringInside,
    ],
    // The actions stand in a row of their own inside the cell, which is as tall as a hit
    // target under a finger: the hit areas of two rows would overlap otherwise.
    actions: [
      lineColor,
      "w-px border-t-ui bg-(--ui-table-row-surface,var(--ui-surface)) px-(--ui-table-cell-padding-x,var(--ui-control-padding)) py-0 text-end align-middle whitespace-nowrap [tr:first-child>&]:border-t-0 pointer-coarse:h-ui-hit",
      "*:inline-flex *:items-center *:justify-end *:gap-1",
      ...sides,
      actionsEditing,
    ],
    detailRow: "",
    // The detail wraps as a page does, whatever the cells above it do.
    detail: [
      lineColor,
      "border-t-ui bg-(--ui-table-row-surface,var(--ui-surface)) p-0 text-start font-ui-normal whitespace-normal",
    ],
    // What a form says that belongs to no field, under the row it is said of and as a part
    // of it: in the row's fill, with no line between them.
    messageRow: [
      "*:px-(--ui-table-cell-padding-x,var(--ui-control-padding)) *:pt-0 *:pb-(--ui-table-cell-padding-y,var(--ui-field-gap)) *:text-start *:font-ui-normal *:whitespace-normal",
      "*:bg-(--ui-table-editor-surface,var(--ui-table-row-surface,var(--ui-surface)))",
      "*:bg-[image:var(--ui-table-editor-surface,linear-gradient(var(--ui-selected),var(--ui-selected)))]",
    ],
    empty: "bg-(--ui-table-row-surface,var(--ui-surface)) p-0",
    summary: [
      room,
      lineColor,
      aligned,
      "border-t-ui bg-(--ui-table-header-surface,var(--ui-sunken)) font-ui-medium whitespace-nowrap",
      ...pinned,
      pinnedEditing,
      ...sides,
    ],
    pagination: [
      lineColor,
      "flex flex-none flex-wrap items-center justify-between gap-ui-control border-t-ui px-(--ui-table-cell-padding-x,var(--ui-control-padding)) py-ui-gutter",
    ],
    rowSummary: "m-0 text-ui-sm text-ui-muted",
  },
});
