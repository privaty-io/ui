import { defineRecipe } from "@privaty/ui/recipes";
import { fills, ring, scrolls } from "./shared.js";

// The scaffolds with more than one pane. Which arrangement a viewport gets is a style here, by
// the compact variants, so that a server's markup is right before a script has run.

export const sidebarPageRecipe = defineRecipe("sidebarPage", {
  base: [
    fills,
    // A row: the sidebar and the main area. Under the compact width a column: the bar, and the
    // main area under it.
    "flex gap-ui-gutter max-ui-compact:flex-col",
  ],
  // The side the sidebar stands on is the order its parts are written in, which is the order
  // the keyboard goes through them in. What a project wants of a side beyond that goes here.
  sides: {
    left: "",
    right: "",
  },
  parts: {
    sidebar: [
      "flex shrink-0 flex-col gap-ui-tile overflow-x-clip",
      "w-(--ui-sidebar-page-sidebar-width,15rem)",
      // A rail holds one control and the tile's own padding and border.
      "[[data-collapsed]>&]:w-(--ui-sidebar-page-rail-width,calc(var(--ui-control-height)_+_2*var(--ui-tile-padding)_+_2*var(--ui-line-width)))",
      "transition-[width] duration-ui-normal ease-ui-out",
      // Under the compact width what it holds is the drawer's.
      "max-ui-compact:hidden",
    ],
    toggle: "flex-none self-end [[data-collapsed]>*>&]:self-center",
    // A column: a list of navigation takes the height that is left and scrolls, what is
    // written before it stays at the top and what is written after it at the bottom. In the
    // drawer the body scrolls, and the column is as tall as the body at the least.
    content: [
      "flex min-h-0 flex-1 flex-col gap-ui-tile *:data-[ui=nav-list]:flex-1",
      "data-in-drawer:min-h-full",
    ],
    bar: "flex flex-none items-center gap-ui-control ui-compact:hidden",
    main: [
      "min-h-0 min-w-0 flex-1",
      "not-data-bare:overflow-y-auto not-data-bare:overscroll-contain",
      ring,
      // Without a tile it is the space of another scaffold, with its bars over it.
      "data-bare:flex data-bare:flex-col data-bare:gap-ui-gutter",
    ],
    drawer: "",
  },
});

export const sidebarToggleRecipe = defineRecipe("sidebarToggle", {
  // Which viewports show it. Its look is the icon button's.
  base: "data-[show-on=compact]:ui-compact:hidden data-[show-on=wide]:max-ui-compact:hidden",
  parts: {
    // Its two icons, of which a viewport shows one.
    wide: "max-ui-compact:hidden",
    compact: "ui-compact:hidden",
    // The picture of a sidebar has it on the left. On the right it is turned over.
    mirrored: "-scale-x-100",
  },
});

// One pane at a time under the compact width: both in the one cell of a grid, the detail over
// the list. The pane that is not seen keeps its place, and so its scroll position, and is
// nothing to assistive technology.
const stacked = "max-ui-compact:col-start-1 max-ui-compact:row-start-1";

// A pane goes out of sight at the far end of the slide, and comes into sight at once: what
// takes the focus as the view changes has to be seen by then. A browser takes the transition
// of the style it changes to, so only the way out names the visibility.
const leaves =
  "max-ui-compact:duration-ui-normal max-ui-compact:ease-ui-out max-ui-compact:transition-[translate]";

// The root clips what slides, and a ring that stands out of a pane with it.
const ringWithin =
  "outline-offset-[calc(var(--ui-focus-width)*-1)] outline-ui-focus focus-visible:outline-(length:--ui-focus-width)";

export const listDetailPageRecipe = defineRecipe("listDetailPage", {
  base: [
    fills,
    "flex gap-ui-gutter",
    "max-ui-compact:grid max-ui-compact:grid-cols-1 max-ui-compact:grid-rows-1 max-ui-compact:overflow-x-clip",
  ],
  parts: {
    list: [
      scrolls,
      ringWithin,
      "min-h-0 w-(--ui-list-detail-page-list-width,18rem) shrink-0 max-ui-compact:w-auto",
      stacked,
      leaves,
      "max-ui-compact:[[data-open]>&]:invisible max-ui-compact:[[data-open]>&]:transition-[visibility]",
    ],
    detail: [
      scrolls,
      ringWithin,
      "min-h-0 min-w-0 flex-1",
      stacked,
      leaves,
      // It comes in from the end, and leaves that way.
      "max-ui-compact:[:not([data-open])>&]:invisible max-ui-compact:[:not([data-open])>&]:translate-x-full",
      "max-ui-compact:[:not([data-open])>&]:transition-[translate,visibility]",
      "max-ui-compact:rtl:[:not([data-open])>&]:-translate-x-full",
    ],
    // The back control and the title. With neither to show there is no row.
    header:
      "mb-ui-tile flex items-center gap-ui-control ui-compact:not-has-[[data-ui=tile-header]]:hidden",
    title: "mb-0 min-w-0 flex-1",
    back: "flex-none ui-compact:hidden",
    empty: "grid h-full place-items-center",
  },
});
