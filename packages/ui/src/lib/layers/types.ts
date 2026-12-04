import type { Snippet } from "svelte";
import type { ClassValue, HTMLAttributes } from "svelte/elements";
import type { InitialFocus } from "../focus-scope/focus.js";
import type { Side } from "../types.js";
import type { Overlay } from "./overlay.svelte.js";

/** Why an overlay opened or closed. Each overlay's own reason type is the part that occurs for it. */
export type CloseReason =
  | "trigger"
  | "escape"
  | "outside-press"
  | "focus-out"
  | "close-button"
  | "select"
  | "swipe"
  | "hover"
  | "focus";

/**
 * What the `trigger` snippet of an overlay is given to spread onto its element: the ARIA
 * wiring, the handlers, and the attachment that tells the overlay which element it is. Spread
 * all of it onto one focusable element, or onto a component that passes it on to one.
 */
export interface TriggerProps {
  "aria-haspopup"?: "dialog" | "menu" | "listbox" | "tree" | "grid";
  "aria-expanded"?: boolean;
  "aria-controls"?: string;
  /** Where the component can be disabled and the element is the page's own: a collapsible. */
  "aria-disabled"?: boolean;
  "aria-describedby"?: string;
  "aria-labelledby"?: string;
  onclick?: (event: MouseEvent) => void;
  /** Where an arrow key opens it as well: a menu. */
  onkeydown?: (event: KeyboardEvent) => void;
  [attachment: symbol]: (node: HTMLElement) => void | (() => void);
}

/** The argument of an overlay's `trigger` snippet. */
export interface TriggerArgs {
  props: TriggerProps;
  /** The current state, for styling the trigger. */
  open: boolean;
}

/** The parts every modal surface is made of. */
export type ModalPart =
  | "backdrop"
  | "header"
  | "title"
  | "description"
  | "body"
  | "footer"
  | "close";

export type ModalClasses = Partial<Record<ModalPart, ClassValue | null>>;

/** The argument of a modal's `children` and `footer` snippets. */
export interface ModalContentArgs {
  /** Closes the surface. Reported as `close-button`. */
  close: () => void;
}

/**
 * What a `Dialog`, a `Drawer` and a `Sheet` have in common. Every attribute that is not listed
 * goes to the surface.
 */
export interface ModalProps extends Omit<
  HTMLAttributes<HTMLDivElement>,
  "title" | "class" | "children"
> {
  /** Bindable. A function binding can refuse a close. */
  open?: boolean;
  /** The visible heading, which names the surface. Without it, pass `aria-label`. */
  title?: string | Snippet;
  /** Supporting text under the title, which describes the surface. */
  description?: string | Snippet;
  /** Default `true`. */
  closeButton?: boolean;
  /** Default `true`. */
  closeOnEscape?: boolean;
  /** A press on the backdrop closes it. Default `true`. */
  closeOnOutsidePress?: boolean;
  /** Where focus goes when it opens. Default `"auto"`: the first control of the content. */
  initialFocus?: InitialFocus;
  /** Default `true`. */
  returnFocus?: boolean;
  /** Keeps the content in the page while closed, hidden and inert. Default `false`. */
  keepMounted?: boolean;
  /** Rendered in place, with no wrapper. Spread `props` onto one focusable element. */
  trigger?: Snippet<[TriggerArgs]>;
  /** The body, which scrolls. */
  children: Snippet<[ModalContentArgs]>;
  /** The row of actions, which stays in place under the body. */
  footer?: Snippet<[ModalContentArgs]>;
  class?: ClassValue | null;
  /** Bindable. The surface; `null` while it is not in the page. */
  ref?: HTMLDivElement | null;
}

export interface ModalFrameProps {
  overlay: Overlay;
  /** The component's name, for warnings: `Dialog`. */
  component: string;
  /** The `data-ui` of the surface. */
  name: string;
  /** The prefix of the parts, where it is not the surface's name. */
  partsName?: string;
  id: string;
  title?: string | Snippet;
  description?: string | Snippet;
  /** The name of the close button. Without one there is no button. */
  closeLabel?: string;
  /** Neither a key nor a press closes it: the content has to offer the way out. */
  trapped?: boolean;
  /**
   * The surface is written inside its backdrop, which scrolls it as a whole when it is taller
   * than the room: a dialog. A surface that stands on an edge scrolls inside instead.
   */
  scrollsWhole?: boolean;
  /** The consumer's attributes for the surface. */
  attributes: HTMLAttributes<HTMLDivElement>;
  /** The component's own state on the surface: `data-size`, `data-side`. */
  marks?: Record<`data-${string}`, string | undefined>;
  class: string;
  backdropClass: string;
  part: (name: Exclude<ModalPart, "backdrop">) => string;
  /** What comes first inside the surface, before the header: a sheet's handle. */
  lead?: Snippet;
  /** Whether a mouse can drag the surface by its header. */
  grip?: boolean;
  /** The edge it can be swiped away to. */
  swipe?: Side;
  body?: Snippet;
  footer?: Snippet;
  /** Bindable. */
  ref?: HTMLDivElement | null;
}

export interface ModalHeaderProps {
  overlay: Overlay;
  /** The prefix of the parts' `data-ui`. */
  partsName: string;
  /** The surface's id. The title and the description are found by it. */
  id: string;
  title?: string | Snippet;
  description?: string | Snippet;
  /** The name of the close button. Without one there is no button. */
  closeLabel?: string;
  /** Whether a mouse can drag the surface by it. */
  grip?: boolean;
  /** What stands over the title: the way back out of a submenu. */
  lead?: Snippet;
  part: (name: "header" | "title" | "description" | "close") => string;
}
