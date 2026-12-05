import { DEV } from "esm-env";
import { getAllContexts, mount, unmount } from "svelte";
import type { Attachment } from "svelte/attachments";
import { isFocusable } from "../internal/focusable.js";
import TooltipHint from "./tooltip-hint.svelte";
import type { TooltipOptions } from "./types.js";

// Sets an attribute for as long as the attachment lives, and puts back what was there.
function lend(node: HTMLElement, name: string, value: string): () => void {
  const before = node.getAttribute(name);
  node.setAttribute(name, value);
  return () => {
    if (before === null) node.removeAttribute(name);
    else node.setAttribute(name, before);
  };
}

function contextsHere(): Map<unknown, unknown> {
  try {
    return getAllContexts();
  } catch {
    // Attached outside a component: the tooltip then has the library's own config.
    return new Map();
  }
}

/**
 * A tooltip of plain text on any focusable element: `{@attach tooltip("Copy link")}`. The same
 * hint as the `Tooltip` component, which is the one for content with markup. No text, or an
 * empty one, shows nothing.
 *
 * It adds listeners of its own and takes no props, so it goes on an element that is already
 * another overlay's trigger. The text reaches assistive technology as the element's
 * description (`relation: "label"`: as its name, `"none"`: not at all), from the moment the
 * page has hydrated. The bubble is put in the page beside the element while it shows, in a box
 * of its own that takes no room and is hidden from assistive technology: the text is said
 * already.
 */
export function tooltip(
  text: string | null | undefined,
  options: TooltipOptions = {},
): Attachment<HTMLElement> {
  return (node): (() => void) | undefined => {
    const parent = node.parentElement;
    if (text === null || text === undefined || text === "" || !parent) return undefined;
    if (DEV && !isFocusable(node)) {
      console.warn(
        "[@privaty/ui] tooltip: the element it is on cannot be focused, so the keyboard " +
          "never shows the hint.",
      );
    }
    const { relation = "description", disabled = false, ...rest } = options;
    const attribute = relation === "label" ? "aria-label" : "aria-description";
    const unlend = disabled || relation === "none" ? undefined : lend(node, attribute, text);
    // Svelte listens for `click` on whatever it mounts into. On the element's parent that
    // makes NVDA say "clickable" of everything in it, so the bubble has a box of its own.
    const holder = document.createElement("span");
    holder.dataset.ui = "tooltip.holder";
    holder.setAttribute("aria-hidden", "true");
    holder.style.display = "contents";
    node.after(holder);
    const hint = mount(TooltipHint, {
      target: holder,
      props: { target: node, content: text, disabled, ...rest },
      context: contextsHere(),
    });
    return () => {
      unlend?.();
      void unmount(hint).then(() => {
        holder.remove();
      });
    };
  };
}
