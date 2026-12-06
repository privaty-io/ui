import { defineRecipe } from "../../recipes/recipe.js";
import { edgeFades } from "./foundations.js";

// The surfaces that block the page. Each is a popover in the top layer with a backdrop of its
// own under it, and the browser gives both a border, a padding, a margin, a size and a
// place: every recipe here sets all of them. The way in and the way out are transitions, as in
// `overlays.ts`.

/** The veil a modal draws over the page. Each modal adds to it through its own `backdrop` part. */
export const backdropRecipe = defineRecipe("backdrop", {
  base: [
    "fixed inset-0 m-0 size-auto border-0 bg-ui-backdrop p-0",
    "transition-opacity duration-ui-normal ease-ui-out starting:opacity-0 data-[state=closed]:opacity-0",
    // It fades as its surface is swiped away.
    "data-[dragging]:opacity-[calc(1-var(--ui-drag-progress,0))] data-[dragging]:transition-none",
  ],
});

// A modal that stands on an edge of the screen rides an on-screen keyboard: the page is kept
// where it is, and the modal moves. This keeps a finger on it, or on its backdrop, from
// panning the page as far as a style can: it stops at the body, which scrolls.
// `layers/page-still.ts` has the rest.
const still = "touch-pinch-zoom";

// What a modal's body is wherever it scrolls. Its edges fade where there is more of it, as a
// scroll area's do, and its scroll padding is that fade, so that a field that takes focus is
// shown clear of it. A header above it and a footer below it keep a part of the padding
// between them to themselves (`--ui-modal-gap`): what scrolls never touches the description or
// the actions. The body gives that part up, so that nothing moves while it is at rest, and
// keeps the rest: a focus ring at its edge needs it.
const body = [
  "min-h-0 flex-1 overflow-auto p-ui-modal",
  "[[data-ui$='.header']+&]:pt-[calc(var(--ui-modal-padding)-var(--ui-modal-gap,0.5rem))]",
  "has-[+[data-ui$='.footer']]:pb-[calc(var(--ui-modal-padding)-var(--ui-modal-gap,0.5rem))]",
  ...edgeFades,
  "scroll-py-(--ui-scroll-area-shadow-size,1.5rem)",
  // It is a tab stop while the keyboard has no other way to scroll it. The ring is drawn inside
  // the edge: the surface clips.
  "outline-offset-[calc(var(--ui-focus-width)*-1)] outline-ui-focus focus-visible:outline-(length:--ui-focus-width)",
];

// What a dialog, a drawer and a sheet lay out the same way: a header and a footer that stay,
// and a body that scrolls between them without taking the page along.
const frameParts = {
  backdrop: "",
  header:
    "grid flex-none grid-cols-[minmax(0,1fr)_auto] items-start gap-x-3 gap-y-1 px-ui-modal pt-ui-modal pb-(--ui-modal-gap,0.5rem)",
  title: "col-start-1 text-ui-lg font-ui-strong text-ui-text",
  description: "col-start-1 text-ui-sm text-ui-muted",
  close: "col-start-2 row-span-2 row-start-1 -me-1.5 -mt-1.5",
  body: [...body, "overscroll-contain"],
  footer:
    "flex flex-none flex-wrap justify-end gap-2 px-ui-modal pt-(--ui-modal-gap,0.5rem) pb-ui-modal",
};

// A surface on the bottom edge goes on below that edge, in its own color. A browser that draws
// the page under its toolbar and around its keyboard has the surface there, and not the page.
// It is paint only: the surface is as tall as it was. Nothing of the surface is clipped for
// it: a popover scrolls by the browser's own styles and would scroll down to this, and WebKit
// clips both ways at a rounded corner when one way is asked for.
const overhang =
  "overflow-visible after:pointer-events-none after:absolute after:inset-x-0 after:top-full after:h-(--ui-modal-overhang,100vh) after:bg-inherit";

// Where the visual viewport ends, from the bottom of the layout viewport: above an on-screen
// keyboard, wherever the browser has panned to.
const aboveKeyboard =
  "bottom-[calc(100%-var(--ui-visual-viewport-top,0px)-var(--ui-visual-viewport-height,100%))]";

export const dialogRecipe = defineRecipe("dialog", {
  base: [
    // As tall as its content. It stands inside its backdrop, which centers it while it fits
    // and scrolls it as a whole when it does not: no part of it scrolls by itself. A height
    // limit of its own (`max-h-full`) makes its body scroll between the header and the footer.
    "relative my-auto flex max-w-full flex-none flex-col p-0",
    "rounded-ui-surface border-ui border-ui-line bg-ui-raised text-ui-md text-ui-text shadow-ui-modal outline-none",
    "transition-[opacity,scale] duration-ui-normal ease-ui-out starting:scale-95 starting:opacity-0",
    "data-[state=closed]:opacity-0 data-[state=closed]:ease-ui-in",
  ],
  sizes: {
    sm: "w-(--ui-dialog-width-sm,24rem)",
    md: "w-(--ui-dialog-width-md,32rem)",
    lg: "w-(--ui-dialog-width-lg,48rem)",
  },
  parts: {
    ...frameParts,
    // The room a dialog has: inside the safe areas and a margin, and above an on-screen
    // keyboard, wherever the browser has panned to. The room is padding, so the veil stays
    // over the whole page and the dialog scrolls behind the keyboard and out again. A browser
    // that scrolls to what has focus stops at the same edges.
    //
    // Safari on iOS counts no end padding of a flex box into what the box scrolls: a dialog
    // that fits the screen and reaches behind the keyboard could not be scrolled out from
    // behind it. So something stands in the padding below, as tall as it and taking no room.
    backdrop: [
      "flex-col items-center overflow-x-hidden overflow-y-auto overscroll-contain open:flex",
      "[--dialog-room-top:calc(var(--ui-visual-viewport-top,0px)+env(safe-area-inset-top,0px)+var(--ui-dialog-margin,1rem))]",
      "[--dialog-room-bottom:calc(max(env(safe-area-inset-bottom,0px),100dvh-var(--ui-visual-viewport-top,0px)-var(--ui-visual-viewport-height,100dvh))+var(--ui-dialog-margin,1rem))]",
      "scroll-pt-(--dialog-room-top) scroll-pb-(--dialog-room-bottom) pt-(--dialog-room-top) pb-(--dialog-room-bottom)",
      "after:-mb-(--dialog-room-bottom) after:block after:h-(--dialog-room-bottom) after:w-full after:flex-none",
      "after:transition-[height,margin] after:duration-ui-normal after:ease-ui-out",
      "pr-[calc(env(safe-area-inset-right,0px)+var(--ui-dialog-margin,1rem))]",
      "pl-[calc(env(safe-area-inset-left,0px)+var(--ui-dialog-margin,1rem))]",
      "transition-[opacity,padding]",
    ],
    // A scroll that starts on it moves the dialog: nothing is held back here.
    body,
  },
});

export const confirmDialogRecipe = defineRecipe("confirmDialog", {
  base: "",
  tones: {
    neutral: "",
    critical: "",
  },
  parts: {
    phrase: "mt-3 grid gap-2 first:mt-0",
    // Text to read, select and copy: it is what has to be typed.
    phraseText:
      "w-fit max-w-full rounded-ui-control border-ui border-ui-line bg-ui-sunken px-2 py-1 font-ui-mono text-ui-sm break-all text-ui-text select-all",
    phraseField: "",
    cancel: "",
    confirm: "",
  },
});

export const drawerRecipe = defineRecipe("drawer", {
  base: [
    "fixed m-0 flex-col p-0 open:flex",
    still,
    "border-ui border-ui-line bg-ui-raised text-ui-md text-ui-text shadow-ui-modal outline-none",
    "transition-[translate,top,bottom] duration-ui-slow ease-ui-out data-[state=closed]:ease-ui-in",
    // Swiped, it is where the finger is, and nothing in it is selected on the way.
    "data-[dragging]:transition-none data-[dragging]:select-none",
  ],
  // The edge it sits on, the borders it keeps, where it slides from, and the strip of backdrop
  // it leaves. On the edges it touches it is padded for the safe areas. It stands in the
  // visual viewport: one that reaches the bottom ends where an on-screen keyboard begins, and
  // goes on under it in its own color.
  sides: {
    right: [
      "top-(--ui-visual-viewport-top,0px) right-0 left-auto h-auto border-y-0 border-r-0",
      aboveKeyboard,
      overhang,
      "w-(--ui-drawer-size) max-w-[calc(100vw-var(--ui-drawer-gap,3rem))] max-ui-compact:w-[calc(100vw-var(--ui-drawer-gap,3rem))]",
      "pt-[env(safe-area-inset-top,0px)] pr-[env(safe-area-inset-right,0px)] pb-[env(safe-area-inset-bottom,0px)]",
      "starting:translate-x-full data-[state=closed]:translate-x-full",
      "data-[dragging]:translate-x-(--ui-drag-offset)",
    ],
    left: [
      "top-(--ui-visual-viewport-top,0px) right-auto left-0 h-auto border-y-0 border-l-0",
      aboveKeyboard,
      overhang,
      "w-(--ui-drawer-size) max-w-[calc(100vw-var(--ui-drawer-gap,3rem))] max-ui-compact:w-[calc(100vw-var(--ui-drawer-gap,3rem))]",
      "pt-[env(safe-area-inset-top,0px)] pb-[env(safe-area-inset-bottom,0px)] pl-[env(safe-area-inset-left,0px)]",
      "starting:-translate-x-full data-[state=closed]:-translate-x-full",
      "data-[dragging]:translate-x-(--ui-drag-offset)",
    ],
    top: [
      "inset-x-0 top-(--ui-visual-viewport-top,0px) bottom-auto w-auto overflow-hidden border-x-0 border-t-0",
      "h-(--ui-drawer-size) max-h-[calc(var(--ui-visual-viewport-height,100dvh)-var(--ui-drawer-gap,3rem))]",
      "pt-[env(safe-area-inset-top,0px)] pr-[env(safe-area-inset-right,0px)] pl-[env(safe-area-inset-left,0px)]",
      "starting:-translate-y-full data-[state=closed]:-translate-y-full",
      "data-[dragging]:translate-y-(--ui-drag-offset)",
    ],
    bottom: [
      "inset-x-0 top-auto w-auto border-x-0 border-b-0",
      aboveKeyboard,
      overhang,
      "h-(--ui-drawer-size) max-h-[calc(var(--ui-visual-viewport-height,100dvh)-var(--ui-drawer-gap,3rem))]",
      "pr-[env(safe-area-inset-right,0px)] pb-[env(safe-area-inset-bottom,0px)] pl-[env(safe-area-inset-left,0px)]",
      "starting:translate-y-full data-[state=closed]:translate-y-full",
      "data-[dragging]:translate-y-(--ui-drag-offset)",
    ],
  },
  // A width for a drawer at the side, a height for one at the top or the bottom.
  sizes: {
    sm: "[--ui-drawer-size:var(--ui-drawer-size-sm,20rem)]",
    md: "[--ui-drawer-size:var(--ui-drawer-size-md,28rem)]",
    lg: "[--ui-drawer-size:var(--ui-drawer-size-lg,40rem)]",
  },
  parts: { ...frameParts, backdrop: still },
});

/**
 * The bottom sheet. It is `Sheet`'s surface, and the surface of every popup that opens as a
 * sheet, so restyling it restyles every bottom sheet of a project.
 */
export const sheetRecipe = defineRecipe("sheet", {
  base: [
    // On the bottom edge of what can be seen, above an on-screen keyboard: as wide as the
    // viewport up to a limit, and as tall as its content up to one.
    "fixed inset-x-0 top-auto m-0 mx-auto h-auto w-full flex-col p-0 open:flex",
    still,
    aboveKeyboard,
    overhang,
    "max-w-(--ui-sheet-max-width,40rem)",
    "max-h-[min(var(--ui-sheet-max-height),calc(var(--ui-visual-viewport-height,100dvh)-env(safe-area-inset-top,0px)))]",
    "pr-[env(safe-area-inset-right,0px)] pb-[env(safe-area-inset-bottom,0px)] pl-[env(safe-area-inset-left,0px)]",
    "rounded-t-ui-popup rounded-b-none border-ui border-b-0 border-ui-line bg-ui-raised text-ui-md text-ui-text shadow-ui-modal outline-none",
    "transition-[translate,bottom] duration-ui-slow ease-ui-out starting:translate-y-full data-[state=closed]:translate-y-full data-[state=closed]:ease-ui-in",
    "data-[dragging]:translate-y-(--ui-drag-offset) data-[dragging]:transition-none data-[dragging]:select-none",
  ],
  parts: {
    ...frameParts,
    backdrop: still,
    // Something to take hold of. The bar is drawn in it, and the whole strip is the target.
    handle:
      "flex h-6 flex-none cursor-grab touch-none items-center justify-center before:h-1 before:w-9 before:rounded-ui-pill before:bg-ui-line-control forced-colors:before:bg-[CanvasText]",
    // A finger on the heading drags the sheet; it does not scroll what is under it.
    header: [frameParts.header, "touch-none pt-0"],
  },
});
