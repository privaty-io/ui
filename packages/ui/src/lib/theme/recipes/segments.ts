import { defineRecipe } from "../../recipes/recipe.js";
import { edgeFades, sizeScope } from "./foundations.js";

// Rows of items of which one is chosen, with a mark that slides to it: the segments of a
// `SegmentedControl` and the tabs of `Tabs`. The mark is placed by `collection/indicator.ts`, which writes
// where the chosen item stands as `--ui-indicator-…` on it.

// The corner of what stands inside the bar, a gap away from the bar's own.
const innerRadius =
  "rounded-[calc(var(--ui-segmented-control-radius,var(--ui-radius-control))-var(--ui-segmented-control-inset,0.125rem))]";

/** One of a few options as segments joined in a bar. The root is the field's. */
export const segmentedControlRecipe = defineRecipe("segmentedControl", {
  // As wide as its bar, or as its label where that is longer. A width it is given (`w-full`)
  // is the bar's, and the segments share it.
  base: "w-fit max-w-full",
  sizes: {
    sm: "",
    md: "",
    lg: "",
  },
  parts: {
    // The messages wrap in the width the bar has, and add nothing to it: a bar that grew with
    // its error would change size as the error comes.
    error: "w-0 min-w-full",
    description: "w-0 min-w-full",
    control: [
      "relative flex h-ui-control items-stretch p-(--ui-segmented-control-inset,0.125rem)",
      "rounded-(--ui-segmented-control-radius,var(--ui-radius-control)) border-ui border-ui-line-control bg-ui-sunken text-ui-control",
      "[[data-invalid]>&]:border-ui-critical-line",
      "[[data-readonly]>&]:border-dashed [[data-readonly]>&]:bg-transparent",
      "[[data-disabled]>&]:opacity-50",
      // Segments that do not fit: the bar scrolls in its own box, with no scrollbar in so low
      // a box, and fades at an edge with more beyond it. Only then does it clip: the hit area
      // of a segment is taller than the bar where the pointer is a finger.
      "data-scrolls:overflow-x-auto data-scrolls:overflow-y-hidden data-scrolls:overscroll-x-contain data-scrolls:[scrollbar-width:none]",
      "data-scrolls:scroll-px-(--ui-scroll-area-shadow-size,1.5rem)",
      ...edgeFades,
    ],
    // A shape and not only a fill: it has a border, which forced colors keeps.
    indicator: [
      "pointer-events-none absolute top-0 left-0 hidden h-(--ui-indicator-height) w-(--ui-indicator-width) translate-x-(--ui-indicator-x) translate-y-(--ui-indicator-y)",
      innerRadius,
      "border-ui border-ui-line-control bg-ui-raised",
      "transition-[translate,width] duration-ui-normal ease-ui-out motion-reduce:transition-none",
      "[[data-indicator]>*>&]:block",
      "[[data-readonly]>*>&]:border-dashed [[data-readonly]>*>&]:bg-transparent",
      "forced-colors:border-[Highlight] forced-colors:bg-[Highlight]",
    ],
    // Its ring is drawn inside it: a bar that scrolls would cut one that stands outside.
    segment: [
      "z-1 flex min-w-max flex-1 basis-0 items-center justify-center gap-(--ui-control-gap) px-ui-control whitespace-nowrap select-none",
      innerRadius,
      "border-ui border-transparent font-ui-medium text-ui-muted outline-offset-[calc(var(--ui-focus-width)*-1)]",
      "aria-checked:text-ui-text",
      "not-disabled:not-aria-disabled:not-aria-checked:not-data-readonly:hover:text-ui-text",
      "data-readonly:cursor-default aria-disabled:opacity-50",
      // Until the indicator knows where to stand, the chosen segment draws it: on a server, and
      // before the page has hydrated.
      "aria-checked:border-ui-line-control aria-checked:bg-ui-raised",
      "data-readonly:aria-checked:border-dashed data-readonly:aria-checked:bg-transparent",
      "[[data-indicator]>*>&]:aria-checked:border-transparent [[data-indicator]>*>&]:aria-checked:bg-transparent",
      // In a bar that scrolls its hit area is its own box: one that reached out sideways
      // would be more to scroll to.
      "[[data-scrolls]>&]:after:min-h-0 [[data-scrolls]>&]:after:min-w-0",
      // Square, for an icon alone.
      "data-icon-only:min-w-[calc(var(--ui-control-height)-2*var(--ui-segmented-control-inset,0.125rem)-2*var(--ui-line-width))] data-icon-only:px-0",
      "forced-colors:aria-checked:border-[Highlight] forced-colors:aria-checked:bg-[Highlight] forced-colors:aria-checked:text-[HighlightText]",
      "forced-colors:[[data-indicator]>*>&]:aria-checked:border-transparent forced-colors:[[data-indicator]>*>&]:aria-checked:bg-transparent",
      "forced-colors:aria-disabled:text-[GrayText] forced-colors:aria-disabled:opacity-100",
    ],
    segmentIcon: "flex shrink-0 items-center",
    segmentLabel: "[[data-icon-only]>&]:sr-only",
  },
});

/**
 * The list of tabs and its panels. What a part looks like in a variant and an orientation it
 * reads off the root, which has both as attributes.
 */
export const tabsRecipe = defineRecipe("tabs", {
  base: "flex min-w-0",
  sizes: sizeScope,
  variants: {
    line: "",
    pill: "",
  },
  orientations: {
    horizontal: "flex-col",
    vertical: "flex-row",
  },
  parts: {
    list: [
      "relative flex min-h-0 min-w-0 shrink-0 gap-(--ui-tabs-gap,0.25rem) border-ui-line",
      "[[data-orientation=vertical]>&]:flex-col",
      // The line the indicator stands on. A border, which forced colors keeps.
      "[[data-variant=line][data-orientation=horizontal]>&]:border-b-ui [[data-variant=line][data-orientation=vertical]>&]:border-e-ui",
      // Tabs that do not fit: the list scrolls along its axis, with no scrollbar beside so
      // little, and fades at an edge with more beyond it. Only then does it clip: the hit
      // area of a tab is larger than the tab where the pointer is a finger.
      "data-scrolls:overflow-x-auto data-scrolls:overflow-y-hidden data-scrolls:overscroll-contain data-scrolls:[scrollbar-width:none]",
      "[[data-orientation=vertical]>&]:data-scrolls:overflow-x-hidden [[data-orientation=vertical]>&]:data-scrolls:overflow-y-auto",
      "data-scrolls:scroll-p-(--ui-scroll-area-shadow-size,1.5rem)",
      ...edgeFades,
    ],
    // A shape and not only a color: a line, or a box with a border, which forced colors keeps.
    indicator: [
      "pointer-events-none absolute top-0 left-0 hidden",
      "transition-[translate,width,height] duration-ui-normal ease-ui-out motion-reduce:transition-none",
      "[[data-indicator]>*>&]:block",
      "[[data-variant=line]>*>&]:bg-ui-accent",
      "[[data-variant=line][data-orientation=horizontal]>*>&]:top-auto [[data-variant=line][data-orientation=horizontal]>*>&]:bottom-0 [[data-variant=line][data-orientation=horizontal]>*>&]:h-(--ui-tabs-indicator-size,2px)",
      "[[data-variant=line][data-orientation=horizontal]>*>&]:w-(--ui-indicator-width) [[data-variant=line][data-orientation=horizontal]>*>&]:translate-x-(--ui-indicator-x)",
      "[[data-variant=line][data-orientation=vertical]>*>&]:start-auto [[data-variant=line][data-orientation=vertical]>*>&]:end-0 [[data-variant=line][data-orientation=vertical]>*>&]:w-(--ui-tabs-indicator-size,2px)",
      "[[data-variant=line][data-orientation=vertical]>*>&]:h-(--ui-indicator-height) [[data-variant=line][data-orientation=vertical]>*>&]:translate-y-(--ui-indicator-y)",
      "[[data-variant=pill]>*>&]:h-(--ui-indicator-height) [[data-variant=pill]>*>&]:w-(--ui-indicator-width) [[data-variant=pill]>*>&]:translate-x-(--ui-indicator-x) [[data-variant=pill]>*>&]:translate-y-(--ui-indicator-y)",
      "[[data-variant=pill]>*>&]:rounded-ui-control [[data-variant=pill]>*>&]:border-ui [[data-variant=pill]>*>&]:border-transparent [[data-variant=pill]>*>&]:bg-ui-accent-soft",
      "forced-colors:[[data-variant=line]>*>&]:bg-[Highlight]",
      "forced-colors:[[data-variant=pill]>*>&]:border-[Highlight] forced-colors:[[data-variant=pill]>*>&]:bg-[Highlight]",
    ],
  },
});

/** One tab: its button in the list, and its panel after the list. */
export const tabRecipe = defineRecipe("tab", {
  // Its ring is drawn inside it: a list that scrolls would cut one that stands outside.
  base: [
    "z-1 flex h-ui-control shrink-0 items-center justify-center gap-(--ui-control-gap) rounded-ui-control px-ui-control whitespace-nowrap select-none",
    "text-ui-control font-ui-medium text-ui-muted outline-offset-[calc(var(--ui-focus-width)*-1)]",
    "aria-selected:text-ui-text not-aria-disabled:not-aria-selected:hover:text-ui-text",
    "aria-disabled:opacity-50",
    "[[data-orientation=vertical]>*>&]:justify-start",
    "[[data-variant=pill]>*>&]:not-aria-disabled:not-aria-selected:hover:bg-ui-hover",
    // In a list that scrolls its hit area is its own box: one that reached out would be more
    // to scroll to.
    "[[data-scrolls]>&]:after:min-h-0 [[data-scrolls]>&]:after:min-w-0",
    // Until the indicator knows where to stand, the selected tab draws it: on a server, and
    // before the page has hydrated.
    "before:pointer-events-none before:absolute before:hidden aria-selected:before:block [[data-indicator]>*>&]:aria-selected:before:hidden",
    "[[data-variant=line]>*>&]:before:bg-ui-accent",
    "[[data-variant=line][data-orientation=horizontal]>*>&]:before:inset-x-0 [[data-variant=line][data-orientation=horizontal]>*>&]:before:bottom-0 [[data-variant=line][data-orientation=horizontal]>*>&]:before:h-(--ui-tabs-indicator-size,2px)",
    "[[data-variant=line][data-orientation=vertical]>*>&]:before:inset-y-0 [[data-variant=line][data-orientation=vertical]>*>&]:before:end-0 [[data-variant=line][data-orientation=vertical]>*>&]:before:w-(--ui-tabs-indicator-size,2px)",
    "[[data-variant=pill]>*>&]:before:inset-0 [[data-variant=pill]>*>&]:before:-z-1 [[data-variant=pill]>*>&]:before:rounded-ui-control [[data-variant=pill]>*>&]:before:border-ui [[data-variant=pill]>*>&]:before:border-transparent [[data-variant=pill]>*>&]:before:bg-ui-accent-soft",
    "forced-colors:[[data-variant=line]>*>&]:before:bg-[Highlight]",
    "forced-colors:[[data-variant=pill]>*>&]:before:border-[Highlight] forced-colors:[[data-variant=pill]>*>&]:before:bg-[Highlight]",
    "forced-colors:[[data-variant=pill]>*>&]:aria-selected:text-[HighlightText]",
    "forced-colors:aria-disabled:text-[GrayText] forced-colors:aria-disabled:opacity-100",
  ],
  parts: {
    icon: "flex shrink-0 items-center",
    label: "flex items-center gap-(--ui-control-gap)",
    // A panel with nothing in it to stop at is a tab stop itself, and shows where focus is.
    panel: [
      "min-h-0 min-w-0 flex-1 outline-offset-[calc(var(--ui-focus-width)*-1)] outline-ui-focus focus-visible:outline-(length:--ui-focus-width)",
      "[[data-orientation=horizontal]>&]:pt-(--ui-tabs-panel-padding,1rem) [[data-orientation=vertical]>&]:ps-(--ui-tabs-panel-padding,1rem)",
    ],
  },
});

// A control of a pagination: as tall as a button and as wide, and wider for a long number.
// It is a button or an anchor, so nothing here goes by `disabled`.
const pageControl = [
  "inline-flex h-ui-control min-w-(--ui-control-height) shrink-0 items-center justify-center px-1",
  "rounded-ui-control border-ui border-transparent text-ui-control font-ui-medium text-ui-text tabular-nums no-underline select-none",
  "not-aria-disabled:not-aria-[current=page]:hover:bg-ui-hover not-aria-disabled:not-aria-[current=page]:active:bg-ui-active",
  // The current page of a row of links is unavailable too, and is not dimmed for it.
  "aria-disabled:not-aria-[current=page]:opacity-50",
  "forced-colors:aria-disabled:not-aria-[current=page]:text-[GrayText] forced-colors:aria-disabled:not-aria-[current=page]:opacity-100",
];
// The chevrons point the way the pages run.
const pageStep = [...pageControl, "rtl:*:-scale-x-100"];

export const paginationRecipe = defineRecipe("pagination", {
  base: [
    // As an item of a grid or a flex box it would be as wide as its row at the least, and
    // the row would never be short of room.
    "flex max-w-full min-w-0 flex-wrap items-center gap-x-4 gap-y-2",
    // Until it has been measured the row may wrap. After that it has the form that fits:
    // what the row has no room for is not drawn, and the text is drawn in its place.
    "[&:not([data-layout])>ul]:flex-wrap",
    "[&[data-layout=compact]>ul>li[data-slot=page]]:hidden [&[data-layout=compact]>ul>li[data-slot=gap]]:hidden",
    "[&[data-trimmed]>ul>li[data-slot=end]]:hidden",
    "[&:not([data-layout=compact])>ul>li[data-slot=status]]:sr-only",
  ],
  sizes: sizeScope,
  parts: {
    pageSize: "shrink-0",
    list: "m-0 flex max-w-full min-w-0 list-none items-center gap-(--ui-pagination-gap,0.25rem) p-0",
    first: pageStep,
    previous: pageStep,
    item: [
      ...pageControl,
      "aria-[current=page]:cursor-default aria-[current=page]:bg-ui-accent aria-[current=page]:text-ui-on-accent",
      "forced-colors:aria-[current=page]:bg-[Highlight] forced-colors:aria-[current=page]:text-[HighlightText]",
    ],
    ellipsis:
      "inline-flex h-ui-control min-w-(--ui-control-height) items-center justify-center text-ui-muted",
    next: pageStep,
    last: pageStep,
    status: "inline-flex h-ui-control items-center px-2 text-ui-control whitespace-nowrap",
  },
});
