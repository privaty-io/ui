import { defineRecipe, sizeScope } from "@privaty/ui/recipes";

// The classes of the navigation. A list writes its direction and its variant on itself, and an
// item writes both on its own root: what stands in the item goes by that, and by nothing
// further out, so a list inside something else with a variant is not reached by it.

export const navListRecipe = defineRecipe("navList", {
  base: "flex min-h-0 min-w-0",
  sizes: sizeScope,
  orientations: {
    // A column takes the height it is given and scrolls inside it.
    vertical: "flex-col",
    horizontal: "flex-row",
  },
  variants: {
    ghost: "",
    underline: "",
  },
  parts: {
    scroller: [
      "min-h-0 min-w-0 flex-1",
      // A column of items has no room kept for a scrollbar: the items of a rail of icons
      // stand in its middle.
      "data-[orientation=vertical]:[scrollbar-gutter:auto]",
      // A row scrolls sideways with no scrollbar under so little, and fades at an edge with
      // more beyond it. What it brings into view stands clear of the fade.
      "data-[orientation=horizontal]:overflow-x-auto data-[orientation=horizontal]:[scrollbar-width:none]",
      "data-[orientation=horizontal]:scroll-px-(--ui-scroll-area-shadow-size,1.5rem)",
    ],
    list: [
      "flex gap-(--ui-nav-list-gap,0.125rem) border-ui-line",
      "[[data-orientation=vertical]>*>&]:flex-col [[data-orientation=horizontal]>*>&]:w-max [[data-orientation=horizontal]>*>&]:min-w-full",
      // The line the mark of the current item stands on. A border, which forced colors keeps.
      "[[data-variant=underline][data-orientation=horizontal]>*>&]:border-b-ui [[data-variant=underline][data-orientation=vertical]>*>&]:border-e-ui",
    ],
  },
});

export const navItemRecipe = defineRecipe("navItem", {
  base: "min-w-0 data-[orientation=horizontal]:shrink-0",
  parts: {
    link: [
      "flex h-ui-control w-full min-w-0 items-center gap-(--ui-control-gap) px-(--ui-nav-item-padding,var(--ui-control-padding)) whitespace-nowrap select-none",
      "rounded-(--ui-nav-item-radius,var(--ui-radius-control)) border-ui border-transparent text-start text-ui-control font-ui-medium text-ui-muted",
      // Its ring is drawn inside it: the list scrolls, and would cut one that stands outside.
      "outline-offset-[calc(var(--ui-focus-width)*-1)]",
      // Under a finger the row itself is as tall as the hit target, as a row of a menu is.
      "pointer-coarse:min-h-ui-hit",
      "not-disabled:not-aria-disabled:hover:text-ui-text",
      // More than a color says which is current: the weight, and the wash or the line.
      "aria-[current]:font-ui-strong aria-[current]:text-ui-text",
      "disabled:opacity-50 aria-disabled:opacity-50",
      "[[data-variant=ghost]>&]:not-disabled:not-aria-disabled:hover:bg-ui-hover [[data-variant=ghost]>&]:not-disabled:not-aria-disabled:active:bg-ui-active",
      "[[data-variant=ghost]>&]:aria-[current]:bg-ui-selected",
      // The line of the current item: under it in a row, beside it in a column.
      "before:pointer-events-none before:absolute before:hidden before:bg-ui-accent [[data-variant=underline]>&]:aria-[current]:before:block",
      "[[data-variant=underline][data-orientation=horizontal]>&]:before:inset-x-0 [[data-variant=underline][data-orientation=horizontal]>&]:before:bottom-0 [[data-variant=underline][data-orientation=horizontal]>&]:before:h-(--ui-nav-item-line,2px)",
      "[[data-variant=underline][data-orientation=vertical]>&]:before:inset-y-0 [[data-variant=underline][data-orientation=vertical]>&]:before:end-0 [[data-variant=underline][data-orientation=vertical]>&]:before:w-(--ui-nav-item-line,2px)",
      // In a rail of icons the item is its icon, in the middle.
      "[[data-collapsed]>&]:justify-center [[data-collapsed]>&]:px-0",
      // Forced colors paints no fill, and dims nothing that is only said to be disabled.
      "forced-colors:[[data-variant=ghost]>&]:aria-[current]:border-[Highlight] forced-colors:before:bg-[Highlight]",
      "forced-colors:aria-disabled:text-[GrayText] forced-colors:aria-disabled:opacity-100",
    ],
    icon: "flex shrink-0 items-center",
    label: [
      "min-w-0 [[data-orientation=vertical]:not([data-collapsed])>*>&]:flex-1",
      // In a rail the label is the name still, and out of sight. Where the item has no icon
      // its first character stands in for one: the text has no size, and its first letter has.
      "[[data-collapsed]:not([data-initial])>*>&]:sr-only",
      "[[data-initial]>*>&]:block [[data-initial]>*>&]:flex-none [[data-initial]>*>&]:text-[length:0px]",
      "[[data-initial]>*>&]:first-letter:text-ui-control [[data-initial]>*>&]:first-letter:uppercase",
    ],
    trailing: "ms-auto flex shrink-0 items-center ps-2 [[data-collapsed]>*>&]:hidden",
  },
});

export const navGroupRecipe = defineRecipe("navGroup", {
  base: [
    "min-w-0 not-first:mt-3",
    // A group that holds no item is not there.
    "[&:not(:has(>ul>li))]:hidden",
    // In a rail of icons a line stands where the label was.
    "data-collapsed:not-first:mt-2 data-collapsed:not-first:border-t-ui data-collapsed:not-first:border-ui-line data-collapsed:not-first:pt-2",
  ],
  parts: {
    label: [
      "overflow-hidden px-(--ui-nav-item-padding,var(--ui-control-padding)) pb-1 text-ui-xs font-ui-medium text-ellipsis whitespace-nowrap text-ui-muted",
      "[[data-collapsed]>&]:sr-only",
    ],
    list: "flex flex-col gap-(--ui-nav-list-gap,0.125rem)",
  },
});
