import { tick, untrack, type Snippet } from "svelte";
import { Overlay } from "../layers/overlay.svelte.js";
import { MenuLevel } from "./menu-level.svelte.js";
import type { Submenu } from "./menu-root.svelte.js";
import type { MenuChangeDetail, MenuCloseReason } from "./types.js";

// A submenu: a level of its own, and the layer it is beside its row. In a sheet it has no
// layer, and the menu shows its level in the place of the one it was opened from.

export interface SubmenuOptions {
  parent: MenuLevel;
  /** The id of the row. */
  id: () => string;
  open: () => boolean;
  /** Writes the bindable `open`. A function binding may refuse. */
  write: (open: boolean) => void;
  onopenchange: () => ((open: boolean, detail: MenuChangeDetail) => void) | undefined;
  disabled: () => boolean;
  label: () => string | Snippet;
  children: () => Snippet;
}

export class SubmenuState implements Submenu {
  readonly level: MenuLevel;
  readonly overlay: Overlay;
  readonly #options: SubmenuOptions;
  #byKey = false;

  /** Create it while the component initializes. */
  constructor(options: SubmenuOptions) {
    this.#options = options;
    const { root } = options.parent;
    this.level = new MenuLevel(root, options.parent, () => `${options.id()}-list`);
    this.level.owner = this;
    this.overlay = new Overlay({
      kind: "popup",
      id: () => this.level.id,
      popup: "menu",
      open: options.open,
      write: options.write,
      onopenchange: options.onopenchange,
      closeOnFocusOut: () => true,
      // A key goes into it. A pointer leaves focus on the row until it is in there itself.
      initialFocus: () => (this.#byKey ? () => this.level.first() ?? null : "none"),
    });
    $effect(() => (options.open() ? untrack(() => root.entered(this)) : undefined));
    $effect(() => {
      const { row } = this;
      return row ? untrack(() => root.known(row, this)) : undefined;
    });
    // A row that can no longer open it closes it.
    $effect(() => {
      if (options.open() && options.disabled()) untrack(() => this.overlay.request(false, null));
    });
  }

  get row(): HTMLElement | null {
    return this.overlay.trigger;
  }

  get surface(): HTMLElement | null {
    return this.overlay.surface;
  }

  get label(): string | Snippet {
    return this.#options.label();
  }

  get labelId(): string {
    return `${this.#options.id()}-label`;
  }

  get children(): Snippet {
    return this.#options.children();
  }

  isOpen = (): boolean => this.#options.open();

  request = (open: boolean, reason: MenuCloseReason | null, byKey = false): boolean => {
    if (open && this.#options.disabled()) return false;
    this.#byKey = byKey;
    // In a sheet the level takes the place of the one it was opened from, and focus with it.
    if (open && this.level.root.sheet) this.level.enter(byKey);
    else if (open) this.level.keyboard = byKey;
    return this.overlay.request(open, reason);
  };

  leave = (byKey: boolean, reason: MenuCloseReason): void => {
    const { parent, root } = this.level;
    const { row } = this;
    if (!this.request(false, reason) || !parent) return;
    parent.keyboard = byKey;
    // Beside its row the layer gives focus back. In a sheet the row is shown again first.
    if (!root.sheet) return;
    void tick().then(() => {
      parent.focus(row ?? undefined, byKey);
    });
  };
}
