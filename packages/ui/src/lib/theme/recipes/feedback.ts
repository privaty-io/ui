import { defineRecipe } from "../../recipes/recipe.js";

// What tells the user something is happening or has happened.

export const spinnerRecipe = defineRecipe("spinner", {
  base: "inline-flex shrink-0 align-[-0.125em]",
  sizes: {
    sm: "[--ui-control-icon:var(--ui-control-icon-sm)]",
    md: "[--ui-control-icon:var(--ui-control-icon-md)]",
    lg: "[--ui-control-icon:var(--ui-control-icon-lg)]",
  },
  parts: {
    // With reduced motion a still icon would read as frozen, so it pulses instead of turning.
    icon: [
      "inline-flex animate-[ui-spin_var(--ui-spinner-duration,0.8s)_linear_infinite]",
      "motion-reduce:animate-[ui-pulse_2s_ease-in-out_infinite]",
    ],
    label: "sr-only",
  },
});

export const skeletonRecipe = defineRecipe("skeleton", {
  // Forced colors replaces a fill with the page's own color, so the placeholder names a system
  // color there or it is not drawn at all.
  base: [
    "animate-[ui-pulse_2s_ease-in-out_infinite] bg-ui-neutral-soft motion-reduce:animate-none",
    "forced-colors:bg-[GrayText]",
  ],
  variants: {
    block: "h-ui-control w-full rounded-ui-control",
    circle: "size-(--ui-control-height) shrink-0 rounded-ui-pill",
    // The root is only the stack; each line is a bar.
    text: "w-full animate-none bg-transparent forced-colors:bg-transparent",
  },
  parts: {
    // One line box of the surrounding text, with a bar about as tall as its letters.
    line: [
      "relative h-[1lh] last:not-first:w-3/5",
      "before:absolute before:inset-x-0 before:top-1/2 before:h-[0.7em] before:-translate-y-1/2 before:rounded-ui-control before:bg-ui-neutral-soft",
      "before:animate-[ui-pulse_2s_ease-in-out_infinite] motion-reduce:before:animate-none",
      "forced-colors:before:bg-[GrayText]",
    ],
  },
});

export const progressRecipe = defineRecipe("progress", {
  base: "grid items-baseline gap-x-2 gap-y-1 text-ui-sm",
  variants: {
    bar: "w-full grid-cols-[minmax(0,1fr)_auto]",
    circle: "w-fit grid-cols-1 justify-items-center",
  },
  sizes: {
    sm: "[--ui-progress-thickness:0.25rem] [--ui-progress-circle-size:var(--ui-control-icon-md)] [--ui-progress-circle-thickness:0.125rem]",
    md: "[--ui-progress-thickness:0.5rem] [--ui-progress-circle-size:var(--ui-control-height-md)] [--ui-progress-circle-thickness:0.25rem]",
    lg: "[--ui-progress-thickness:0.75rem] [--ui-progress-circle-size:calc(var(--ui-control-height-md)*2)] [--ui-progress-circle-thickness:0.375rem]",
  },
  tones: {
    neutral: "[--ui-progress-color:var(--ui-neutral)]",
    accent: "[--ui-progress-color:var(--ui-accent)]",
    info: "[--ui-progress-color:var(--ui-info)]",
    positive: "[--ui-progress-color:var(--ui-positive)]",
    warning: "[--ui-progress-color:var(--ui-warning)]",
    critical: "[--ui-progress-color:var(--ui-critical)]",
  },
  parts: {
    label: "truncate font-ui-medium text-ui-text",
    value: [
      "col-start-2 row-start-1 text-ui-muted tabular-nums",
      // In a ring the value sits in the middle, where the smallest ring has no room for it.
      "in-data-[variant=circle]:absolute in-data-[variant=circle]:inset-0 in-data-[variant=circle]:grid in-data-[variant=circle]:place-items-center in-data-[variant=circle]:text-ui-xs",
      "in-data-[size=sm]:in-data-[variant=circle]:hidden in-data-[size=md]:in-data-[variant=circle]:text-[0.625rem]",
    ],
    // The track is the progressbar. While it has no aria-valuenow, the value is unknown.
    track: [
      "relative col-span-full h-(--ui-progress-thickness) w-full overflow-hidden rounded-(--ui-progress-radius,var(--ui-radius-pill))",
      "border-ui border-ui-line-control bg-(--ui-progress-track,var(--ui-sunken))",
      "in-data-[variant=circle]:size-(--ui-progress-circle-size) in-data-[variant=circle]:overflow-visible in-data-[variant=circle]:rounded-none in-data-[variant=circle]:border-0 in-data-[variant=circle]:bg-transparent",
    ],
    ring: "fill-none stroke-(--ui-progress-track,var(--ui-line-control)) [stroke-width:var(--ui-progress-circle-thickness)] [r:calc(50%-var(--ui-progress-circle-thickness)/2)]",
    // One part in two forms: the fill of a bar, and the arc of a ring.
    indicator: [
      "h-full w-[calc(var(--ui-progress-fraction)*100%)] rounded-[inherit] bg-(--ui-progress-color) transition-[width,stroke-dasharray] duration-ui-normal ease-ui-out",
      "forced-colors:bg-[Highlight] forced-colors:stroke-[Highlight]",
      "in-data-[variant=bar]:in-[[role=progressbar]:not([aria-valuenow])]:w-2/5 in-data-[variant=bar]:in-[[role=progressbar]:not([aria-valuenow])]:animate-[ui-progress-slide_1.6s_ease-in-out_infinite]",
      "motion-reduce:in-data-[variant=bar]:in-[[role=progressbar]:not([aria-valuenow])]:w-full motion-reduce:in-data-[variant=bar]:in-[[role=progressbar]:not([aria-valuenow])]:animate-[ui-pulse_2s_ease-in-out_infinite]",
      "fill-none stroke-(--ui-progress-color) [stroke-linecap:round] [stroke-width:var(--ui-progress-circle-thickness)] [r:calc(50%-var(--ui-progress-circle-thickness)/2)]",
      // A round line end would leave a dot at zero.
      "[stroke-dasharray:var(--ui-progress-fraction)_1] in-[[aria-valuenow='0']]:opacity-0",
      "in-data-[variant=circle]:in-[[role=progressbar]:not([aria-valuenow])]:origin-center in-data-[variant=circle]:in-[[role=progressbar]:not([aria-valuenow])]:animate-[ui-spin_1s_linear_infinite] in-data-[variant=circle]:in-[[role=progressbar]:not([aria-valuenow])]:[stroke-dasharray:0.25_1]",
      "motion-reduce:in-data-[variant=circle]:in-[[role=progressbar]:not([aria-valuenow])]:animate-[ui-pulse_2s_ease-in-out_infinite]",
    ],
  },
});

export const loadingOverlayRecipe = defineRecipe("loadingOverlay", {
  // The ring is for focus that waits here while the content cannot hold it. It is drawn inside
  // the edge, where nothing around the region can clip it.
  base: "relative outline-offset-[calc(var(--ui-focus-width)*-1)] outline-ui-focus focus-visible:outline-(length:--ui-focus-width)",
  parts: {
    // Its own stacking context while it loads, so that nothing in it is painted over the veil.
    content:
      "transition-opacity duration-ui-normal [[data-loading]>&]:isolate [[data-veiled]>&]:opacity-(--ui-loading-overlay-dim,0.5)",
    // It fades in when it comes after the page did. One that a server rendered is simply there.
    veil: "absolute inset-0 transition-opacity duration-ui-normal ease-ui-out data-[late]:starting:opacity-0 data-[state=closed]:opacity-0 data-[state=closed]:ease-ui-in",
    // On the middle of the region until the component moves it to the middle of what is seen.
    spinner: "absolute top-1/2 left-1/2 flex -translate-1/2 text-ui-text",
    status: "sr-only",
  },
});

export const alertRecipe = defineRecipe("alert", {
  base: [
    "flex items-start gap-2 rounded-(--ui-alert-radius,var(--ui-radius-surface)) border-ui border-(--ui-alert-line)",
    "p-(--ui-alert-padding,var(--ui-tile-padding)) text-ui-sm text-ui-text",
    // The way out: it fades and gives up its room. The component writes the height it starts
    // from, since no height collapses from `auto`.
    "h-(--ui-alert-height,auto) data-[state=closed]:h-0 data-[state=closed]:min-h-0 data-[state=closed]:overflow-clip",
    "data-[state=closed]:border-y-0 data-[state=closed]:py-0 data-[state=closed]:opacity-0",
    "data-[state=closed]:transition-[height,padding,border-width,opacity] data-[state=closed]:duration-ui-normal data-[state=closed]:ease-ui-in",
  ],
  tones: {
    neutral:
      "[--ui-alert-soft:var(--ui-neutral-soft)] [--ui-alert-on-soft:var(--ui-on-neutral-soft)] [--ui-alert-line:var(--ui-neutral-line)]",
    accent:
      "[--ui-alert-soft:var(--ui-accent-soft)] [--ui-alert-on-soft:var(--ui-on-accent-soft)] [--ui-alert-line:var(--ui-accent-line)]",
    info: "[--ui-alert-soft:var(--ui-info-soft)] [--ui-alert-on-soft:var(--ui-on-info-soft)] [--ui-alert-line:var(--ui-info-line)]",
    positive:
      "[--ui-alert-soft:var(--ui-positive-soft)] [--ui-alert-on-soft:var(--ui-on-positive-soft)] [--ui-alert-line:var(--ui-positive-line)]",
    warning:
      "[--ui-alert-soft:var(--ui-warning-soft)] [--ui-alert-on-soft:var(--ui-on-warning-soft)] [--ui-alert-line:var(--ui-warning-line)]",
    critical:
      "[--ui-alert-soft:var(--ui-critical-soft)] [--ui-alert-on-soft:var(--ui-on-critical-soft)] [--ui-alert-line:var(--ui-critical-line)]",
  },
  variants: {
    soft: "bg-(--ui-alert-soft)",
    outline: "bg-ui-surface",
  },
  parts: {
    // As tall as one line of the text, so it centers on the first line whatever follows.
    icon: "inline-flex h-[1lh] shrink-0 items-center text-(--ui-alert-on-soft)",
    content: "min-w-0 flex-1",
    title: "font-ui-medium text-(--ui-alert-on-soft)",
    body: "",
    actions: "mt-2 flex flex-wrap items-center gap-2",
    close: [
      "inline-flex size-[1lh] shrink-0 items-center justify-center rounded-ui-control text-(--ui-alert-on-soft)",
      "not-disabled:hover:bg-ui-hover not-disabled:active:bg-ui-active",
    ],
  },
});
