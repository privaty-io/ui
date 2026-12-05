import { defineRecipe } from "../../recipes/recipe.js";

// The region of toasts and a toast. The region is a popover that is always shown, so that it
// stands in the top layer, over a modal too. It is as large as its toasts and no larger.

// Clear of the edge, of what the device cuts off, and of what an on-screen keyboard covers:
// the component writes how much of the page cannot be seen at each end.
const atTop =
  "top-[calc(var(--ui-toaster-offset,1rem)+env(safe-area-inset-top,0px)+var(--ui-toaster-hidden-top,0px))]";
const atBottom =
  "bottom-[calc(var(--ui-toaster-offset,1rem)+env(safe-area-inset-bottom,0px)+var(--ui-toaster-hidden-bottom,0px))]";
const atStart =
  "start-[max(var(--ui-toaster-offset,1rem),env(safe-area-inset-left,0px),env(safe-area-inset-right,0px))]";
const atEnd =
  "end-[max(var(--ui-toaster-offset,1rem),env(safe-area-inset-left,0px),env(safe-area-inset-right,0px))]";
const centered = "inset-x-0 mx-auto";

export const toasterRecipe = defineRecipe("toaster", {
  base: [
    // What a browser gives a popover (centered, bordered, filled) is taken off.
    "fixed inset-auto m-0 overflow-visible border-0 bg-transparent p-0 text-ui-text outline-none",
    "w-[min(var(--ui-toast-width,22.5rem),calc(100vw-2*var(--ui-toaster-offset,1rem)))]",
    // A compact viewport: as wide as the screen, less the margin, whichever side was asked for.
    "max-ui-compact:inset-x-[max(var(--ui-toaster-offset,1rem),env(safe-area-inset-left,0px),env(safe-area-inset-right,0px))]",
    "max-ui-compact:mx-0 max-ui-compact:w-auto",
  ],
  placements: {
    top: [atTop, centered],
    "top-start": [atTop, atStart],
    "top-end": [atTop, atEnd],
    bottom: [atBottom, centered],
    "bottom-start": [atBottom, atStart],
    "bottom-end": [atBottom, atEnd],
  },
  parts: {
    // Each toast carries the gap under it, which goes with the toast as it leaves. The last
    // one's is taken back here.
    list: "m-0 -mb-(--ui-toaster-gap,0.5rem) flex list-none flex-col p-0",
  },
});

// Where a toast comes from, and where a swipe takes it: the edge the region is at, and the
// nearer side for a region in a corner. The way in goes by an attribute the component takes
// off, not by `starting:`, which would run again whenever the region is shown anew.
const fromTop = "data-[fresh]:-translate-y-4";
const fromBottom = "data-[fresh]:translate-y-4";
const toStart =
  "data-[dragging]:translate-x-(--ui-drag-offset) data-[swiped]:-translate-x-full rtl:data-[swiped]:translate-x-full";
const toEnd =
  "data-[dragging]:translate-x-(--ui-drag-offset) data-[swiped]:translate-x-full rtl:data-[swiped]:-translate-x-full";
const toTop = "data-[dragging]:translate-y-(--ui-drag-offset) data-[swiped]:-translate-y-full";
const toBottom = "data-[dragging]:translate-y-(--ui-drag-offset) data-[swiped]:translate-y-full";

export const toastRecipe = defineRecipe("toast", {
  base: [
    "relative flex items-start gap-2 rounded-(--ui-toast-radius,var(--ui-radius-popup)) border-ui border-(--ui-toast-line,var(--ui-line))",
    "bg-ui-raised p-(--ui-toast-padding,0.75rem) text-ui-sm text-ui-text shadow-ui-popup",
    "mb-(--ui-toaster-gap,0.5rem) outline-offset-(--ui-focus-offset) outline-ui-focus focus-visible:outline-(length:--ui-focus-width)",
    // The way in: it slides from the edge. The way out: it fades and gives up its room, from
    // the height the component writes, since no height collapses from `auto`.
    "transition-[translate,opacity] duration-ui-normal ease-ui-out data-[fresh]:opacity-0",
    "h-(--ui-toast-height,auto) data-[state=closed]:h-0 data-[state=closed]:min-h-0 data-[state=closed]:overflow-clip",
    "data-[state=closed]:mb-0 data-[state=closed]:border-y-0 data-[state=closed]:py-0 data-[state=closed]:opacity-0",
    "data-[state=closed]:transition-[height,margin,padding,border-width,opacity,translate] data-[state=closed]:ease-ui-in",
    "data-[dragging]:transition-none data-[dragging]:select-none",
  ],
  tones: {
    neutral: "",
    info: "[--ui-toast-line:var(--ui-info-line)] [--ui-toast-mark:var(--ui-on-info-soft)]",
    positive:
      "[--ui-toast-line:var(--ui-positive-line)] [--ui-toast-mark:var(--ui-on-positive-soft)]",
    warning: "[--ui-toast-line:var(--ui-warning-line)] [--ui-toast-mark:var(--ui-on-warning-soft)]",
    critical:
      "[--ui-toast-line:var(--ui-critical-line)] [--ui-toast-mark:var(--ui-on-critical-soft)]",
  },
  placements: {
    top: [fromTop, toTop],
    "top-start": [fromTop, toStart],
    "top-end": [fromTop, toEnd],
    bottom: [fromBottom, toBottom],
    "bottom-start": [fromBottom, toStart],
    "bottom-end": [fromBottom, toEnd],
  },
  parts: {
    // As tall as one line of the text, so it centers on the first line whatever follows.
    icon: "inline-flex h-[1lh] shrink-0 items-center text-(--ui-toast-mark,var(--ui-muted))",
    content: "min-w-0 flex-1",
    title: "font-ui-medium",
    description: "text-ui-muted",
    // The button is taller than a line. It gives that back, so a toast with one line is as
    // tall with an action as without, and the button stands on the line.
    action: "-my-[calc((var(--ui-control-height-sm)-1lh)/2)] shrink-0 self-center",
    close: [
      "inline-flex size-[1lh] shrink-0 items-center justify-center rounded-ui-control text-ui-muted",
      "not-disabled:hover:bg-ui-hover not-disabled:active:bg-ui-active",
    ],
  },
});
