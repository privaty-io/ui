import { untrack } from "svelte";
import { on } from "svelte/events";
import { Overlay } from "../layers/overlay.svelte.js";
import type { TriggerProps } from "../layers/types.js";
import { presentationFor } from "../presentation/viewport.svelte.js";
import type { Presentation } from "../types.js";
import type { PickerChangeDetail, PickerCloseReason } from "./types.js";

// The popup of a picker, as state: open and closed, beside the box or as a sheet, and where
// focus goes. A picker creates one, spreads `triggerProps` onto the button in its box, and
// draws the popup with `PickerPopup`.

export interface PickerOptions {
  /** The id of the field. */
  id: () => string;
  /** What the button says it opens. Default: a dialog. */
  popup?: "dialog" | "listbox";
  open: () => boolean;
  write: (open: boolean) => void;
  onopenchange: () => ((open: boolean, detail: PickerChangeDetail) => void) | undefined;
  presentation: () => Presentation | undefined;
  /** The box of the field: the popup stands under it, and a press in it is no press outside. */
  box: () => HTMLElement | null;
  /** What takes focus in the popup as it opens. */
  into: () => HTMLElement | null;
  /** Whether the popup cannot open: the field is disabled or read-only. */
  locked: () => boolean;
  /** As the popup opens, whichever way: what it holds starts where the value is. */
  onopen?: () => void;
  closeOnEscape: () => boolean | undefined;
  closeOnOutsidePress: () => boolean | undefined;
  closeOnFocusOut: () => boolean | undefined;
  keepMounted: () => boolean | undefined;
}

// Where focus goes when the popup has closed: the segment it was on, or the field's tab stop.
function segmentIn(box: HTMLElement | null): HTMLElement | null {
  const active = document.activeElement;
  if (
    active instanceof HTMLElement &&
    active.matches("[data-segment]") &&
    box?.contains(active) === true
  ) {
    return active;
  }
  return box?.querySelector<HTMLElement>('[data-segment][tabindex="0"]') ?? null;
}

export class Picker {
  readonly overlay: Overlay;
  readonly #options: PickerOptions;

  /** Create it while the component initializes. */
  constructor(options: PickerOptions) {
    this.#options = options;
    this.overlay = new Overlay({
      kind: () => (presentationFor(options.presentation()) === "sheet" ? "modal" : "popup"),
      id: () => this.popupId,
      popup: options.popup ?? "dialog",
      open: options.open,
      write: options.write,
      onopenchange: options.onopenchange,
      box: options.box,
      origin: () => segmentIn(options.box()),
      closeOnEscape: () => options.closeOnEscape() ?? true,
      closeOnOutsidePress: () => options.closeOnOutsidePress() ?? true,
      closeOnFocusOut: () => options.closeOnFocusOut() ?? true,
      initialFocus: () => options.into,
      keepMounted: () => options.keepMounted() ?? false,
    });
    let was = false;
    // Before the popup is rendered, so that it is rendered where it starts.
    $effect.pre(() => {
      const now = options.open();
      if (now && !was) untrack(() => options.onopen?.());
      was = now;
    });
    // A field that can no longer be changed has no popup to change it in.
    $effect(() => {
      if (options.locked() && options.open()) untrack(() => this.overlay.request(false, null));
    });
    $effect((): (() => void) | undefined => {
      const box = options.box();
      if (!box) return undefined;
      return on(box, "keydown", (event) => {
        if (!event.altKey || event.key !== "ArrowDown" || options.locked()) return;
        event.preventDefault();
        this.overlay.request(true, "trigger");
      });
    });
  }

  get popupId(): string {
    return `${this.#options.id()}-popup`;
  }

  get open(): boolean {
    return this.#options.open();
  }

  /** Whether the popup is open as a sheet. */
  get sheet(): boolean {
    return this.overlay.modal;
  }

  get box(): HTMLElement | null {
    return this.#options.box();
  }

  /** For the button in the box. A field that cannot be changed has a button that does nothing. */
  get triggerProps(): TriggerProps {
    const props = this.overlay.triggerProps;
    return this.#options.locked() ? { ...props, onclick: undefined } : props;
  }

  close = (reason: PickerCloseReason = "close-button"): void => {
    this.overlay.request(false, reason);
  };

  /** For the surface: `Alt+ArrowUp` closes as `Escape` does. */
  key = (event: KeyboardEvent): void => {
    if (!event.altKey || event.key !== "ArrowUp") return;
    event.preventDefault();
    this.close("escape");
  };
}
