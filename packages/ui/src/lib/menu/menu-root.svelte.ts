import { DEV } from "esm-env";
import { getContext, setContext, untrack, type Snippet } from "svelte";
import { focusQuietly, tabStopBeside, usingKeyboard, watchModality } from "../focus-scope/focus.js";
import type { Overlay } from "../layers/overlay.svelte.js";
import type { Point } from "./aim.js";
import { MenuLevel } from "./menu-level.svelte.js";
import type { MenuCloseReason } from "./types.js";

// What a menu and everything in it share: which submenus are open, and what closes them all.

const levelKey = Symbol("menu level");

/** For the list of a level: what is rendered inside it belongs to that level. */
export function setLevel(level: MenuLevel): void {
  setContext(levelKey, level);
}

/** The level an item component is in. Outside a menu there is none: it renders nothing. */
export function useLevel(component: string): MenuLevel | undefined {
  const level = getContext<MenuLevel | undefined>(levelKey);
  if (!level && DEV) {
    console.warn(`[@privaty/ui] ${component}: used outside a Menu. It renders nothing.`);
  }
  return level;
}

/** A submenu, as the menu it is in knows it. */
export interface Submenu {
  readonly level: MenuLevel;
  readonly row: HTMLElement | null;
  readonly surface: HTMLElement | null;
  readonly label: string | Snippet;
  /** The id of the row's label, which names the list. */
  readonly labelId: string;
  readonly children: Snippet;
  isOpen: () => boolean;
  /** Opens or closes it for a cause the user gave. False when it stayed as it was. */
  request: (open: boolean, reason: MenuCloseReason | null, byKey?: boolean) => boolean;
  /** Closes it, with focus back on its row. */
  leave: (byKey: boolean, reason: MenuCloseReason) => void;
}

export class MenuRoot {
  readonly overlay: Overlay;
  readonly level: MenuLevel;
  /** The submenus that are open, outermost first. A sheet shows the last in its own place. */
  path = $state.raw<Submenu[]>([]);
  /** Where the pointer was last seen over a row, since the menu opened. */
  pointer: Point | null = null;
  // Focus starts on the last row: the menu was opened with `ArrowUp`.
  #fromEnd = false;
  readonly #submenus = new Map<HTMLElement, Submenu>();
  readonly #closeOnSelect: () => boolean;

  /** Create it while the component initializes. */
  constructor(overlay: Overlay, id: () => string, closeOnSelect: () => boolean) {
    this.overlay = overlay;
    this.#closeOnSelect = closeOnSelect;
    this.level = new MenuLevel(this, null, () => `${id()}-list`);
    $effect(() => {
      watchModality();
    });
    // Before focus goes in: a row that a key led to shows its ring.
    $effect.pre(() => {
      if (!overlay.open) return;
      this.pointer = null;
      untrack(() => (this.level.keyboard = usingKeyboard()));
    });
    // A submenu that a sheet shows in its place has no layer of its own to close it.
    $effect(() => {
      if (overlay.open) return;
      untrack(() => {
        for (const submenu of this.path.toReversed()) submenu.request(false, null);
      });
    });
  }

  /** Whether the menu is open as a sheet. */
  get sheet(): boolean {
    return this.overlay.modal;
  }

  /** For `keydown` on the trigger: an arrow opens the menu, at the end it points to. */
  triggerKey = (event: KeyboardEvent): void => {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    this.#fromEnd = event.key === "ArrowUp";
    if (this.overlay.open) this.level.focus(this.start() ?? undefined, true);
    else this.overlay.request(true, "trigger");
  };

  /** The row focus starts on. */
  start = (): HTMLElement | null => {
    const row = this.#fromEnd ? this.level.last() : this.level.first();
    this.#fromEnd = false;
    return row ?? null;
  };

  submenuOf(row: HTMLElement): Submenu | undefined {
    return this.#submenus.get(row);
  }

  /** The submenu that is open from a level. */
  childOf(level: MenuLevel): Submenu | undefined {
    return this.path.find((submenu) => submenu.level.parent === level);
  }

  /** For a submenu while its row is in the page. Returns what forgets it. */
  known(row: HTMLElement, submenu: Submenu): () => void {
    this.#submenus.set(row, submenu);
    return () => {
      this.#submenus.delete(row);
    };
  }

  /** For a submenu while it is open. Returns what takes it off again. */
  entered(submenu: Submenu): () => void {
    this.path = [...this.path, submenu];
    return () => {
      this.path = this.path.filter((other) => other !== submenu);
    };
  }

  /** An item was activated. `own` is what the item says about closing. */
  selected(own: boolean | undefined): void {
    if (own ?? this.#closeOnSelect()) this.close("select");
  }

  /** Closes every level, the innermost first. */
  close(reason: MenuCloseReason): void {
    for (const submenu of this.path.toReversed()) submenu.request(false, reason);
    this.overlay.request(false, reason);
  }

  /**
   * `Tab`: everything closes, and focus moves on from the trigger. False where there is no
   * trigger to move on from, and the key is left to the browser.
   */
  tabOut(back: boolean): boolean {
    const { trigger, surface } = this.overlay;
    const next = trigger && surface ? (tabStopBeside(trigger, surface, back) ?? trigger) : null;
    this.close("focus-out");
    if (next) focusQuietly(next);
    return next !== null;
  }
}
