import { defineRecipe } from "../../recipes/recipe.js";
import { sizeScope } from "./foundations.js";

// Small pieces of content: labels, tokens, key caps, and the empty state.

export const badgeRecipe = defineRecipe("badge", {
  base: [
    "inline-flex items-center gap-1 rounded-(--ui-badge-radius,var(--ui-radius-control)) border-ui border-transparent",
    "font-ui-medium whitespace-nowrap",
  ],
  sizes: {
    sm: "px-1 text-ui-xs [--ui-control-icon:0.75rem]",
    md: "px-1.5 py-0.5 text-ui-xs [--ui-control-icon:0.75rem]",
    lg: "px-2 py-0.5 text-ui-sm [--ui-control-icon:0.875rem]",
  },
  // A tone only assigns the badge's colors and a variant only uses them, so a tone a project
  // adds is one entry and works with every variant.
  tones: {
    neutral:
      "[--ui-badge-solid:var(--ui-neutral)] [--ui-badge-on-solid:var(--ui-on-neutral)] [--ui-badge-soft:var(--ui-neutral-soft)] [--ui-badge-on-soft:var(--ui-on-neutral-soft)] [--ui-badge-line:var(--ui-neutral-line)]",
    accent:
      "[--ui-badge-solid:var(--ui-accent)] [--ui-badge-on-solid:var(--ui-on-accent)] [--ui-badge-soft:var(--ui-accent-soft)] [--ui-badge-on-soft:var(--ui-on-accent-soft)] [--ui-badge-line:var(--ui-accent-line)]",
    info: "[--ui-badge-solid:var(--ui-info)] [--ui-badge-on-solid:var(--ui-on-info)] [--ui-badge-soft:var(--ui-info-soft)] [--ui-badge-on-soft:var(--ui-on-info-soft)] [--ui-badge-line:var(--ui-info-line)]",
    positive:
      "[--ui-badge-solid:var(--ui-positive)] [--ui-badge-on-solid:var(--ui-on-positive)] [--ui-badge-soft:var(--ui-positive-soft)] [--ui-badge-on-soft:var(--ui-on-positive-soft)] [--ui-badge-line:var(--ui-positive-line)]",
    warning:
      "[--ui-badge-solid:var(--ui-warning)] [--ui-badge-on-solid:var(--ui-on-warning)] [--ui-badge-soft:var(--ui-warning-soft)] [--ui-badge-on-soft:var(--ui-on-warning-soft)] [--ui-badge-line:var(--ui-warning-line)]",
    critical:
      "[--ui-badge-solid:var(--ui-critical)] [--ui-badge-on-solid:var(--ui-on-critical)] [--ui-badge-soft:var(--ui-critical-soft)] [--ui-badge-on-soft:var(--ui-on-critical-soft)] [--ui-badge-line:var(--ui-critical-line)]",
  },
  variants: {
    soft: "bg-(--ui-badge-soft) text-(--ui-badge-on-soft)",
    solid: "bg-(--ui-badge-solid) text-(--ui-badge-on-solid)",
    outline: "border-(--ui-badge-line) text-(--ui-badge-on-soft)",
    dot: "gap-1.5 border-0 p-0 font-ui-normal text-ui-text",
  },
  parts: {
    // Drawn as a border, which forced colors keeps.
    dot: "size-0 shrink-0 rounded-ui-pill border-[0.25em] border-(--ui-badge-solid)",
    icon: "inline-flex shrink-0",
    // The one part with a text baseline: it is what the badge sits on the line by.
    label: "self-baseline",
  },
});

export const tagRecipe = defineRecipe("tag", {
  base: [
    "inline-flex h-[calc(var(--ui-control-height)-0.5rem)] max-w-(--ui-tag-max-width,100%) items-center gap-1 px-[0.5em] align-middle",
    "rounded-(--ui-tag-radius,var(--ui-radius-pill)) border-ui border-ui-neutral-line bg-(--ui-tag-background,var(--ui-neutral-soft))",
    // One step under the control's text, and never under the smallest text size.
    "text-[length:max(var(--ui-font-size-xs),calc(var(--ui-control-font-size)-0.125rem))] text-(--ui-tag-text,var(--ui-on-neutral-soft)) data-disabled:opacity-50",
  ],
  sizes: sizeScope,
  parts: {
    icon: "inline-flex shrink-0",
    label: "min-w-0 truncate rounded-ui-control",
    remove: [
      "-mr-[0.25em] inline-flex size-[1.25em] shrink-0 items-center justify-center rounded-ui-pill [--ui-control-icon:0.875em]",
      "not-disabled:hover:bg-ui-hover not-disabled:active:bg-ui-active",
    ],
    removeText: "sr-only",
  },
});

export const kbdRecipe = defineRecipe("kbd", {
  // Border and background come from the text color, so one key cap reads on any surface.
  base: [
    "inline-block rounded-ui-control border-ui border-current/25 bg-current/10 px-[0.4em] py-[0.05em] align-baseline",
    "font-ui-mono text-[0.85em] leading-[1.2] font-ui-normal whitespace-nowrap",
    "shadow-[inset_0_-1px_0_color-mix(in_oklab,currentColor_25%,transparent)]",
  ],
});

export const emptyStateRecipe = defineRecipe("emptyState", {
  base: "flex flex-col items-center text-center",
  sizes: {
    sm: "gap-1 p-3 text-ui-sm",
    md: "gap-2 p-6 text-ui-sm",
    // The padding gives way in a narrow container.
    lg: "gap-3 p-[clamp(1.5rem,8cqi,4rem)] text-ui-md",
  },
  parts: {
    // The icon's size is set here and not on the root, where it would reach the buttons in the
    // actions as well.
    icon: [
      "inline-flex text-ui-subtle",
      "[[data-size=sm]>&]:[--ui-control-icon:1.25rem] [[data-size=md]>&]:[--ui-control-icon:2rem] [[data-size=lg]>&]:[--ui-control-icon:3rem]",
    ],
    title: "font-ui-medium text-ui-text [[data-size=lg]>&]:text-ui-lg",
    description: "max-w-(--ui-empty-state-max-width,28rem) text-ui-muted",
    content: "max-w-full",
    actions: "mt-1 flex flex-wrap items-center justify-center gap-2",
  },
});
