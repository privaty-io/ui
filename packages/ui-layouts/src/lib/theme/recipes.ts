import { defineRecipe } from "@privaty/ui/recipes";

// The classes of the layouts. Every one is written out in full: Tailwind finds classes by
// reading this file as text. A surface here is a core `Tile` or `Canvas`, which brings its own
// recipe; what stands below is the arrangement on top of it.

// What every scaffold says of the space it is given: all of it. In a frame that is what the
// bars leave, in a box with a height the box, and in the main area of another scaffold that.
const fills = "h-full min-h-0 min-w-0 flex-1";

// A surface that scrolls what it holds. At its end it does not go on to scroll the page.
const scrolls = "overflow-y-auto overscroll-contain";

const ring =
  "outline-offset-(--ui-focus-offset) outline-ui-focus focus-visible:outline-(length:--ui-focus-width)";

export const frameRecipe = defineRecipe("frame", {
  base: [
    // A column as tall as the screen: a bar keeps its height, and the scaffold has the rest
    // and scrolls inside it. The small viewport height, so that nothing moves as the bars of
    // a phone's browser slide away.
    "flex h-svh flex-col",
    // Around a page that scrolls as a whole, the frame grows with the page.
    "has-[[data-ui=page][data-scroll=page]]:h-auto has-[[data-ui=page][data-scroll=page]]:min-h-svh",
  ],
  parts: {
    skipLink: "",
  },
});

export const headerRecipe = defineRecipe("header", {
  // A row that wraps, and the container its parts ask about their room. The script takes the
  // row through its forms (`data-form`) and keeps the widest that fits; until it has, the
  // width of the container is the guess.
  base: "@container flex shrink-0 flex-wrap items-center gap-x-ui-gutter gap-y-2",
  parts: {
    leading: "flex shrink-0 items-center gap-1",
    brand: [
      "flex min-h-ui-control min-w-0 items-center gap-x-2 rounded-ui-control",
      ring,
      // Beside content that has a row of its own, the brand has what the actions leave, and
      // the title in it is cut.
      "[[data-form=wrapped]>&]:flex-1 [[data-form=wrapped]>&]:basis-0",
      "[:not([data-form])>&]:@max-ui-compact:flex-1 [:not([data-form])>&]:@max-ui-compact:basis-0",
    ],
    title: "truncate font-ui-strong text-ui-text",
    description: [
      "truncate text-ui-sm text-ui-muted",
      // The first thing to go.
      "[[data-form=brief]>*>&]:hidden [[data-form=wrapped]>*>&]:hidden",
      "[:not([data-form])>*>&]:@max-ui-compact:hidden",
    ],
    content: [
      "min-w-0 flex-auto",
      "[[data-form=wrapped]>&]:order-last [[data-form=wrapped]>&]:basis-full",
      "[:not([data-form])>&]:@max-ui-compact:order-last [:not([data-form])>&]:@max-ui-compact:basis-full",
    ],
    actions: "ml-auto flex shrink-0 items-center gap-1",
  },
});

export const footerRecipe = defineRecipe("footer", {
  base: "flex shrink-0 flex-wrap items-center gap-x-ui-gutter gap-y-1 py-[calc(var(--ui-tile-padding)/2)] text-ui-sm text-ui-muted",
  parts: {
    content: "min-w-0",
    trailing: "ml-auto min-w-0",
  },
});

export const pageRecipe = defineRecipe("page", {
  base: [
    fills,
    // The application's stance: pinned to its space, with the content scrolling in it.
    "data-[scroll=content]:overflow-y-auto data-[scroll=content]:overscroll-contain",
    // The document's stance: as tall as what it holds, and at least the space it has. A
    // height of its own would hold it to a space that has one, and it gives way to nothing.
    "data-[scroll=page]:h-auto data-[scroll=page]:min-h-full",
    "data-[scroll=page]:shrink-0 data-[scroll=page]:basis-auto",
    ring,
  ],
  parts: {
    // A page without a tile is arranged by the project's class. In a grid of its making the
    // header takes a row of its own.
    header: "[[data-bare]>&]:col-span-full",
    content: "mx-auto w-full max-w-(--ui-page-content-width,none)",
  },
});

export const pageHeaderRecipe = defineRecipe("pageHeader", {
  // More room under it than a tile's header has: what follows is a page, not a pane.
  base: "@container mb-[calc(var(--ui-tile-padding)*2)] flex flex-wrap items-start gap-x-ui-gutter gap-y-2",
  parts: {
    // Beside a back link the trail is the longer way up, and goes where room is short.
    breadcrumbs: "min-w-0 basis-full [[data-back]>&]:@max-ui-compact:hidden",
    leading: "flex min-h-ui-control-sm shrink-0 items-center gap-1",
    back: "shrink-0",
    // The title and what is said of it. It gives way to the actions down to a width, and
    // below that the actions take a line of their own.
    heading: "min-w-0 flex-[1_1_14rem]",
    title:
      "text-(length:--ui-page-header-title-size,var(--text-ui-xl)) leading-(--text-ui-xl--line-height) font-ui-strong wrap-break-word text-ui-text",
    description: "mt-1 text-ui-sm text-ui-muted",
    actions: "ml-auto flex shrink-0 flex-wrap items-center gap-2 [[data-stacked]>&]:ml-0",
    content: "min-w-0 basis-full",
  },
});

export const centeredPageRecipe = defineRecipe("centeredPage", {
  // The column has auto margins, which center it while it fits and let go when it does not:
  // a card taller than the space starts at the top, where its heading is.
  base: ["flex", fills, scrolls, ring],
  sizes: {
    sm: "[--centered-page-width:var(--ui-centered-page-width-sm,20rem)]",
    md: "[--centered-page-width:var(--ui-centered-page-width-md,24rem)]",
    lg: "[--centered-page-width:var(--ui-centered-page-width-lg,32rem)]",
  },
  parts: {
    column: "m-auto flex w-full max-w-(--centered-page-width) flex-col gap-ui-gutter",
    // A card that stands alone reads better with room around what it holds.
    card: "p-(--ui-centered-page-padding,calc(var(--ui-tile-padding)*4))",
    header: "mb-[calc(var(--ui-tile-padding)*2)]",
    // The page's heading, and larger than the heading of a pane. It wraps, and is not cut.
    title: "text-ui-lg font-ui-strong whitespace-normal",
    footer: "text-center text-ui-sm text-ui-muted",
  },
});

export { navGroupRecipe, navItemRecipe, navListRecipe } from "./nav-recipes.js";
