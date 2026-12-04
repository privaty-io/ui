import { untrack } from "svelte";
import { createAttachmentKey } from "svelte/attachments";
import { on } from "svelte/events";
import {
  focusBack,
  focusInto,
  originOf,
  tabOutOf,
  tabWithin,
  watchModality,
  type FocusOrigin,
  type InitialFocus,
} from "../focus-scope/focus.js";
import { Presence } from "../presence/presence.svelte.js";
import { exemptAttribute, holdModal } from "./modality.js";
import { afterPress, hide, keepFocusIn, show, swallow } from "./overlay-support.js";
import { openLayer, type LayerKind, type OpenLayer } from "./stack.js";
import type { CloseReason, TriggerProps } from "./types.js";

// What every overlay component is built on: its state and binding, its trigger, its place in
// the top layer and on the stack, and where focus goes. A component creates one `Overlay`,
// spreads `triggerProps` into its trigger snippet, renders its surface while `mounted` with
// `popover="manual"`, `data-state` and `inert`, and attaches `hold` to it. A modal renders a
// backdrop before its surface, in the same way, and attaches `holdBackdrop` to that.

// A component's `onopenchange` names the reasons that occur for it. Declared this way, any of
// them fits here as it is.
type OpenChange = {
  handler(open: boolean, detail: { reason: CloseReason }): void;
}["handler"];

export interface OverlayOptions {
  /** A function is asked as the overlay opens, and its answer holds until it has closed. */
  kind: LayerKind | (() => LayerKind);
  /** The id of the surface. */
  id: () => string;
  /** What the trigger says it opens. */
  popup: NonNullable<TriggerProps["aria-haspopup"]>;
  open: () => boolean;
  /** Writes the bindable prop. A function binding may refuse. */
  write: (open: boolean) => void;
  onopenchange: () => OpenChange | undefined;
  /** What it is attached to when it has no trigger. */
  anchor?: () => Element | null;
  /**
   * The box the trigger stands in, where other buttons in it work the overlay too (the chevron
   * beside a text field): a press there is no press outside.
   */
  box?: () => Element | null;
  /**
   * Where focus goes back to, in place of the trigger: the field of a picker, whose trigger
   * is the button beside it. Asked as the overlay opens.
   */
  origin?: () => HTMLElement | null;
  closeOnEscape?: () => boolean;
  closeOnOutsidePress?: () => boolean;
  closeOnFocusOut?: () => boolean;
  initialFocus?: () => InitialFocus | undefined;
  /** Whether a text field may take focus by itself as it opens. A sheet says no. */
  focusText?: () => boolean;
  returnFocus?: () => boolean;
  keepMounted?: () => boolean;
}

export class Overlay {
  /** The element the trigger props were spread onto. */
  trigger = $state.raw<HTMLElement | null>(null);
  surface = $state.raw<HTMLElement | null>(null);
  /** A modal's backdrop. */
  backdrop = $state.raw<HTMLElement | null>(null);
  readonly presence: Presence;
  readonly #options: OverlayOptions;
  readonly #key = createAttachmentKey();
  // Why it is closing, for where focus goes afterwards.
  #reason: CloseReason | null = null;
  #hydrated = $state(false);
  // A modal is modal for as long as it can be seen, and gives focus back when it has left.
  #held = false;
  #afterExit: (() => void) | null = null;
  // Decided as it opens, where it is a function, and kept until the next opening.
  #kind = $state<LayerKind>("popup");

  /** Create it while the component initializes. */
  constructor(options: OverlayOptions) {
    this.#options = options;
    this.presence = new Presence({ open: options.open, element: () => this.surface });
    const { kind } = options;
    if (typeof kind === "function") {
      let was = false;
      // Before anything is rendered for the opening, so that it is rendered as what it is.
      $effect.pre(() => {
        const now = options.open();
        if (now && !was) this.#kind = untrack(kind);
        was = now;
      });
    } else {
      this.#kind = kind;
    }
    $effect(() => {
      this.#hydrated = true;
    });
    // In the top layer for as long as it can be seen.
    $effect((): (() => void) | undefined => {
      const { surface, backdrop } = this;
      if (!surface || !this.presence.present) return undefined;
      if (backdrop) show(backdrop);
      show(surface);
      const release = this.modal ? holdModal(surface, backdrop) : undefined;
      this.#held = true;
      return () => {
        this.#held = false;
        release?.();
        // A dialog stands inside its backdrop, which scrolls it. The next opening starts at
        // the top: a browser keeps the place of what it hides, and gives it back.
        if (backdrop?.contains(surface) === true) backdrop.scrollTop = 0;
        hide(surface);
        hide(backdrop);
        this.#afterExit?.();
        this.#afterExit = null;
      };
    });
    $effect((): (() => void) | undefined => {
      if (!this.modal || !this.presence.leaving) return undefined;
      return on(window, "keydown", swallow, { capture: true });
    });
    // A layer of the stack from the moment it opens until it starts to leave.
    $effect((): (() => void) | undefined => {
      const { surface } = this;
      if (!surface || !options.open()) return undefined;
      return untrack(() => this.#opened(surface));
    });
  }

  get open(): boolean {
    return this.#options.open();
  }

  /** Whether it blocks the page. Where that is decided as it opens, for this opening. */
  get modal(): boolean {
    return this.#kind === "modal";
  }

  /** Whether to render the surface. A closed overlay renders nothing on a server. */
  get mounted(): boolean {
    return this.presence.present || (this.#options.keepMounted?.() === true && this.#hydrated);
  }

  /**
   * A change the user caused. It writes the binding, and reports the change unless the binding
   * refused it. Without a reason nothing is reported. Returns whether the state is now `open`.
   */
  request(open: boolean, reason: CloseReason | null): boolean {
    if (this.#options.open() === open) return true;
    this.#options.write(open);
    if (this.#options.open() !== open) return false;
    this.#reason = reason;
    if (reason !== null) this.#options.onopenchange()?.(open, { reason });
    return true;
  }

  /** For a Done or Cancel button in the content, and for the surface's own close button. */
  close = (): void => {
    this.request(false, "close-button");
  };

  /** For the `trigger` snippet. */
  get triggerProps(): TriggerProps {
    const open = this.#options.open();
    return {
      "aria-haspopup": this.#options.popup,
      "aria-expanded": open,
      "aria-controls": open ? this.#options.id() : undefined,
      onclick: this.#press,
      [this.#key]: this.#keep,
    };
  }

  /** The attachment for the surface. */
  hold = (node: HTMLElement): (() => void) => {
    this.surface = node;
    return () => {
      if (this.surface === node) this.surface = null;
    };
  };

  /** The attachment for a trigger its component wires itself: the row that opens a submenu. */
  holdTrigger = (node: HTMLElement): (() => void) => this.#keep(node);

  /** The attachment for a modal's backdrop. */
  holdBackdrop = (node: HTMLElement): (() => void) => {
    this.backdrop = node;
    return () => {
      if (this.backdrop === node) this.backdrop = null;
    };
  };

  readonly #press = (): void => {
    this.request(!this.#options.open(), "trigger");
  };

  readonly #keep = (node: HTMLElement): (() => void) => {
    this.trigger = node;
    return () => {
      if (this.trigger === node) this.trigger = null;
    };
  };

  #opened(surface: HTMLElement): () => void {
    const options = this.#options;
    watchModality();
    const active = document.activeElement;
    const focused = active instanceof HTMLElement && active !== document.body ? active : null;
    const anchor = options.anchor?.() ?? null;
    // The trigger, as it was when the layer opened: a pressed button is not always focused.
    const origin = originOf(options.origin?.() ?? this.trigger ?? focused);
    const from = this.trigger ?? anchor;
    // A dialog stands inside its backdrop, and shows with it: nothing hidden takes focus.
    if (this.backdrop?.contains(surface) === true) show(this.backdrop);
    show(surface);
    const layer = openLayer(
      {
        kind: this.#kind,
        surface: () => this.surface,
        trigger: () => this.trigger,
        box: () => options.box?.() ?? null,
        backdrop: () => this.backdrop,
        close: (reason) => this.request(false, reason),
        closeOnEscape: () => options.closeOnEscape?.() ?? true,
        closeOnOutsidePress: () => options.closeOnOutsidePress?.() ?? true,
        closeOnFocusOut: () => options.closeOnFocusOut?.() ?? false,
      },
      from ?? focused,
    );
    focusInto(surface, options.initialFocus?.(), options.focusText?.() ?? true);

    // An element that leaves the page is told to its observer, as a box with no size.
    const leaves = new ResizeObserver(() => {
      if (from?.isConnected === false) this.request(false, null);
    });
    if (from) leaves.observe(from);
    const untab = this.#tabbing(surface, from, layer);
    const unkeep = keepFocusIn(surface);

    return () => {
      untab?.();
      unkeep();
      leaves.disconnect();
      const below = layer.below();
      layer.remove();
      this.#restore(surface, origin, below);
    };
  }

  // Tab leaves a popup at its ends, in the order of the page, and stays inside a modal.
  #tabbing(surface: HTMLElement, from: Element | null, layer: OpenLayer): (() => void) | undefined {
    if (this.modal) {
      return on(window, "keydown", (event) => {
        if (layer.topModal()) tabWithin(event, surface, `[${exemptAttribute}]`);
      });
    }
    if (!(from instanceof HTMLElement)) return undefined;
    return on(surface, "keydown", (event) => {
      tabOutOf(event, surface, from);
    });
  }

  // Focus goes back to where the layer was opened from, unless the user has put it somewhere.
  #restore(surface: HTMLElement, origin: FocusOrigin, below: HTMLElement | null): void {
    const reason = this.#reason;
    this.#reason = null;
    if (this.#options.returnFocus?.() === false || reason === "focus-out") return;
    const back = (): void => {
      const active = document.activeElement;
      const lost = active === null || active === document.body || surface.contains(active);
      if (lost) focusBack(origin, below);
    };
    const settled = reason === "outside-press" ? afterPress(back) : back;
    // A modal's trigger is inert until the modal has left. Without a way out to wait for, or
    // when the whole component goes, that is now.
    if (this.modal && this.#held) this.#afterExit = settled;
    else settled();
  }
}
