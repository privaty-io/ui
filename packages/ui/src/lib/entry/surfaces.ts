// What content stands on.

export { default as Canvas } from "../canvas/canvas.svelte";
export type { CanvasProps } from "../canvas/types.js";
export { default as Collapsible } from "../collapsible/collapsible.svelte";
export type {
  CollapsibleChangeDetail,
  CollapsibleClasses,
  CollapsibleProps,
} from "../collapsible/types.js";
export { default as Divider } from "../divider/divider.svelte";
export type { DividerClasses, DividerProps } from "../divider/types.js";
export { default as ScrollArea } from "../scroll-area/scroll-area.svelte";
export type { ScrollAreaOrientation, ScrollAreaProps } from "../scroll-area/types.js";
// For a surface that scrolls and is no `ScrollArea`: it is a landmark or a pane already, and a
// box around its content would stand between the two. The attachment marks its edges and,
// asked to, makes it a tab stop while the keyboard could not scroll it otherwise.
export { scrollEdges, type ScrollStop } from "../scroll-area/edges.js";
// For a row or a column that keeps one of its items in view: it scrolls the box and nothing
// else, where `scrollIntoView` takes the page along.
export { revealAlong } from "../collection/indicator.js";
export { default as TileHeader } from "../tile-header/tile-header.svelte";
export type { TileHeaderClasses, TileHeaderProps } from "../tile-header/types.js";
export { default as Tile } from "../tile/tile.svelte";
export type { TileClasses, TileProps, TileVariant, TileVariants } from "../tile/types.js";
export { default as Tab } from "../tabs/tab.svelte";
export { default as Tabs } from "../tabs/tabs.svelte";
export type {
  TabClasses,
  TabProps,
  TabsActivation,
  TabsClasses,
  TabsProps,
  TabsVariant,
  TabsVariants,
} from "../tabs/types.js";
