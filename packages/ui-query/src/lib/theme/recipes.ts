import { defineRecipe } from "@privaty/ui/recipes";

// The classes of the filter bar. Every one is written out in full: Tailwind finds classes by
// reading this file as text. The controls in the bar are core's and bring their own recipes;
// what stands below is the row they stand in, and the editor's stack.

const gap = "gap-(--ui-filter-bar-gap,0.5rem)";

export const filterBarRecipe = defineRecipe("filterBar", {
  // A row that wraps. Nothing in it is hidden or collapsed where room is short.
  base: ["flex min-w-0 flex-wrap items-center", gap],
  parts: {
    search: [
      "[--filter-bar-search:var(--ui-filter-bar-search-width,16rem)]",
      // As wide as its token while the bar has twice that, and a row of its own in a bar
      // that has not: the basis is then far over the row's width, and far under nothing else.
      "max-w-full min-w-[min(var(--filter-bar-search),100%)] grow-0 basis-[calc((var(--filter-bar-search)*2-100%)*999)]",
    ],
    preset: "shrink-0",
    // The list is no box of its own: its chips stand in the bar's row and wrap with it.
    chips: "contents",
    chip: "flex max-w-full min-w-0",
    add: "shrink-0",
    count: "",
    clear: "shrink-0",
    extra: ["flex min-w-0 flex-wrap items-center", gap],
    // As wide as its token beside its anchor, and as the sheet it is in on a compact viewport.
    editor:
      "flex w-(--ui-filter-bar-editor-width,20rem) max-w-full flex-col gap-ui-field max-ui-compact:w-full",
    editorField: "",
    editorOperator: "",
    editorValue: "",
    editorFooter: "flex justify-end gap-2 pt-1",
  },
});
