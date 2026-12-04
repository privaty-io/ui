import { defineRecipe } from "../../recipes/recipe.js";

// A menu: actions in a list that opens from a button. Its surface is the shared `popup`, or the
// shared `sheet` on a compact viewport, and its rows are the shared `item`. Unlike an option of
// a chooser, a row of a menu has focus: `data-active` marks the row focus is on or was on last,
// and the ring is drawn on the one that has it now.

export const menuRecipe = defineRecipe("menu", {
  base: "flex-col",
  presentations: {
    // No larger than the room beside its trigger: the list scrolls.
    popover: [
      "p-0 open:flex",
      "w-max min-w-(--ui-menu-min-width,10rem) max-w-[min(var(--ui-menu-max-width,20rem),var(--ui-available-width,100vw))] max-h-(--ui-available-height,100vh)",
      // A submenu is written in the list it opens from. Its first row stands level with the
      // row that opened it: higher by its own padding and border.
      "[[role=menu]_&]:-mt-[calc(var(--ui-menu-padding,0.25rem)+var(--ui-line-width))]",
    ],
    // A plain container in the body of a sheet, which does the scrolling.
    sheet: "flex",
  },
  parts: {
    list: [
      "min-h-0 flex-1 scroll-py-1 overflow-auto overscroll-contain p-(--ui-menu-padding,0.25rem) outline-none",
      // In a sheet the rows line up with its heading.
      "data-sheet:-mx-(--ui-item-padding) data-sheet:flex-none data-sheet:overflow-visible data-sheet:p-0",
    ],
    // The way back out of a submenu, over the heading of the sheet.
    back: "col-start-1 -ms-2 justify-self-start",
  },
});

export const menuItemRecipe = defineRecipe("menuItem", {
  base: [
    "no-underline not-aria-disabled:cursor-pointer",
    // The browser's own ring is never shown. The item's is, on the row that has focus: a row
    // that opened a submenu stays marked, and has given its focus away.
    "outline-0 [[data-keyboard]_&]:data-active:not-focus:outline-0",
  ],
  tones: {
    neutral: "",
    critical:
      "text-ui-on-critical-soft data-active:bg-ui-critical-soft [&>[data-ui='menu-item.icon']]:text-current",
  },
  parts: {
    indicator: "",
    icon: "flex shrink-0 items-center",
    // One line: a label that is too long is cut off.
    label: "truncate",
    description: "",
    // A hint for a keyboard, which a sheet is not used with.
    shortcut: "shrink-0 ps-4 text-ui-xs text-ui-muted [[data-roomy]>&]:hidden",
    trailing: "ms-0",
    chevron: "flex shrink-0 items-center text-ui-muted rtl:-scale-x-100",
  },
});

export const menuGroupRecipe = defineRecipe("menuGroup", {
  parts: {
    label: "px-ui-item pt-2 pb-1 text-ui-xs font-ui-medium text-ui-muted",
  },
});

/** A line, which forced colors keeps: it is a border, from edge to edge of the list. */
export const menuSeparatorRecipe = defineRecipe("menuSeparator", {
  base: "-mx-(--ui-menu-padding,0.25rem) my-1 border-t border-ui-line [[data-sheet]_&]:mx-0",
});
