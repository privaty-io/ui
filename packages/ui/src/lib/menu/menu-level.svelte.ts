import { untrack } from "svelte";
import { isDisabledItem, rovingIndex } from "../collection/roving.js";
import { Typeahead, typesCharacter } from "../collection/typeahead.js";
import { focusQuietly } from "../focus-scope/focus.js";
import { revealIn } from "../layers/keyboard.js";
import { headsFor } from "./aim.js";
import type { MenuRoot, Submenu } from "./menu-root.svelte.js";

// One level of a menu: the menu itself, or the inside of a submenu. Focus is on its rows (a
// roving tab stop), and the rows are whatever is in the list, in the order of the page: an
// item that is added or removed while the menu is open is simply there or not.

const rowSelector = "[data-ui='menu-item']";
// How long the pointer rests on a row before its submenu opens, and how long on another row
// before a submenu that it seemed to be heading for gives way.
const rest = 150;
const settle = 300;

/** The rows of a list, without those of a menu that is nested in it. */
export function rowsOf(list: HTMLElement | null): HTMLElement[] {
  if (!list) return [];
  return [...list.querySelectorAll<HTMLElement>(rowSelector)].filter(
    (row) => row.closest("[role='menu']") === list,
  );
}

function textOf(row: HTMLElement): string {
  return row.dataset.text ?? row.querySelector("[data-ui='menu-item.label']")?.textContent ?? "";
}

export class MenuLevel {
  readonly root: MenuRoot;
  /** The level this one was opened from. Null for the menu itself. */
  readonly parent: MenuLevel | null;
  /** The submenu this level is the inside of. */
  owner: Submenu | null = null;
  /** The element with the menu role. Written by the list. */
  list = $state.raw<HTMLElement | null>(null);
  /** The row focus is on, or was on last. */
  active = $state.raw<HTMLElement | null>(null);
  /** Whether a key put focus where it is: the row then shows its ring. */
  keyboard = $state(false);
  /** How many rows have a mark or an icon. The labels of the others keep level with theirs. */
  marks = $state(0);
  readonly #id: () => string;
  readonly #typeahead = new Typeahead();
  #timer: ReturnType<typeof setTimeout> | undefined;
  #entering = false;

  /** Create it while the component initializes. */
  constructor(root: MenuRoot, parent: MenuLevel | null, id: () => string) {
    this.root = root;
    this.parent = parent;
    this.#id = id;
    $effect(() => {
      if (!this.list || !this.#entering) return;
      untrack(() => {
        this.#entering = false;
        this.focus(this.first(), this.keyboard);
      });
    });
    $effect(() => () => {
      clearTimeout(this.#timer);
    });
    $effect((): (() => void) | undefined => {
      const { list } = this;
      if (!list) {
        this.active = null;
        return undefined;
      }
      // What was typed in a menu that has closed is no start of a search in the next.
      this.#typeahead.reset();
      // The row focus was on has left the menu: the keyboard stays in the menu.
      const rows = new MutationObserver(() => {
        if (this.active?.isConnected !== false) return;
        this.active = null;
        const held = document.activeElement;
        const lost = held === null || held === document.body || held === list.closest("[popover]");
        if (lost && root.overlay.open) this.focus(this.first() ?? list, this.keyboard);
      });
      rows.observe(list, { childList: true, subtree: true });
      // An anchored menu gets its height a frame after it is shown, and focus is in it by then.
      const sized = new ResizeObserver(() => {
        if (this.active === document.activeElement) this.#reveal(this.active);
      });
      sized.observe(list);
      return () => {
        rows.disconnect();
        sized.disconnect();
      };
    });
  }

  /** The id of the list. */
  get id(): string {
    return this.#id();
  }

  get rows(): HTMLElement[] {
    return rowsOf(this.list);
  }

  first(): HTMLElement | undefined {
    return this.rows.find((row) => !isDisabledItem(row));
  }

  last(): HTMLElement | undefined {
    return this.rows.findLast((row) => !isDisabledItem(row));
  }

  /** Focus goes to the first row once the list is in the page. */
  enter(byKey: boolean): void {
    this.#entering = true;
    this.keyboard = byKey;
  }

  /** Puts focus on a row, and shows it. */
  focus(row: HTMLElement | undefined, byKey: boolean): void {
    if (!row) return;
    this.keyboard = byKey;
    // A ring on a row goes by every list around it.
    if (!byKey) for (let up = this.parent; up; up = up.parent) up.keyboard = false;
    focusQuietly(row);
    this.#reveal(row);
  }

  // Scrolls a row into what can be seen of the menu.
  #reveal(row: HTMLElement | null): void {
    const surface = row?.closest<HTMLElement>("[popover]");
    if (row && surface) revealIn(surface, row);
  }

  #rowOf(target: EventTarget | null): HTMLElement | null {
    const row = target instanceof Element ? target.closest<HTMLElement>(rowSelector) : null;
    return row?.closest("[role='menu']") === this.list ? row : null;
  }

  /** For `focusin` on the list. Focus in a menu nested in it leaves the active row as it is. */
  focused = (event: FocusEvent): void => {
    const row = this.#rowOf(event.target);
    if (row && !isDisabledItem(row)) this.active = row;
  };

  /** For `keydown` on the list. A key in a menu nested in it is that menu's. */
  key = (event: KeyboardEvent): void => {
    if (event.defaultPrevented || event.isComposing) return;
    const row = this.#rowOf(event.target);
    if (!row && event.target !== this.list) return;
    const { rows } = this;
    const from = row ? rows.indexOf(row) : -1;
    const states = rows.map((item) => ({ disabled: isDisabledItem(item), text: textOf(item) }));
    const to = rovingIndex(event, states, from, { orientation: "vertical", wrap: true });
    if (to !== undefined) {
      event.preventDefault();
      this.focus(rows.at(to), true);
      return;
    }
    // A space belongs to what is being typed, and activates otherwise.
    const types = typesCharacter(event) && (event.key !== " " || this.#typeahead.typing());
    if (!types) {
      this.#act(event, row);
      return;
    }
    event.preventDefault();
    const index = this.#typeahead.type(event.key, states, from);
    if (index !== -1) this.focus(rows.at(index), true);
  };

  #act(event: KeyboardEvent, row: HTMLElement | null): void {
    const { root, list, owner } = this;
    const rtl = list !== null && getComputedStyle(list).direction === "rtl";
    const [into, out] = rtl ? ["ArrowLeft", "ArrowRight"] : ["ArrowRight", "ArrowLeft"];
    const { key } = event;
    if (key === "Enter" || key === " ") {
      // The browser follows a link for Enter by itself, and that is a click.
      if (!row || (key === "Enter" && row instanceof HTMLAnchorElement)) return;
      event.preventDefault();
      row.click();
    } else if (key === into) {
      const submenu = row ? root.submenuOf(row) : undefined;
      if (submenu?.request(true, "trigger", true) === true) event.preventDefault();
    } else if (key === out || (key === "Escape" && root.sheet)) {
      if (!owner) return;
      event.preventDefault();
      owner.leave(true, "escape");
    } else if (key === "Escape") {
      // The layer closes, and gives focus back to the row it was opened from.
      if (this.parent) this.parent.keyboard = true;
    } else if (key === "Tab" && !root.sheet && !event.ctrlKey && !event.metaKey && !event.altKey) {
      // Left to the browser where there is no trigger to move on from.
      const moved = root.tabOut(event.shiftKey);
      if (moved) event.preventDefault();
    }
  }

  /** For `mousedown` on the list. A press on a row that is disabled takes no focus. */
  pressed = (event: MouseEvent): void => {
    const row = this.#rowOf(event.target);
    if (row && isDisabledItem(row)) event.preventDefault();
  };

  /** For `pointermove` on the list: the pointer makes the row it is over the one with focus. */
  moved = (event: PointerEvent): void => {
    const row = this.#rowOf(event.target);
    if (row) this.#hover(row, event);
  };

  #hover(row: HTMLElement, event: PointerEvent): void {
    const from = this.root.pointer;
    const to = { x: event.clientX, y: event.clientY };
    this.root.pointer = to;
    // A finger does not hover. Neither does a pointer that rests while the list scrolls under
    // it, or that the menu opened under: the first place it is seen at is no move.
    if (event.pointerType === "touch" || !from || (from.x === to.x && from.y === to.y)) return;
    // The pointer is in here: the level this was opened from stops waiting for it.
    this.parent?.keep();
    if (isDisabledItem(row)) return;
    clearTimeout(this.#timer);
    const open = this.root.childOf(this);
    const box = open && open.row !== row ? open.surface?.getBoundingClientRect() : undefined;
    // On its way to the submenu the pointer crosses other rows. One of them is meant only
    // when it stays there.
    if (box && headsFor(from, to, box)) {
      this.#timer = setTimeout(() => {
        this.#reach(row);
      }, settle);
      return;
    }
    this.#reach(row);
  }

  /** Stops what waits for the pointer to settle. */
  keep(): void {
    clearTimeout(this.#timer);
  }

  #reach(row: HTMLElement): void {
    if (!row.isConnected) return;
    if (document.activeElement !== row) this.focus(row, false);
    const submenu = this.root.submenuOf(row);
    if (!submenu || submenu.isOpen() || this.root.sheet) return;
    this.#timer = setTimeout(() => {
      if (this.active === row && row.isConnected) submenu.request(true, "trigger", false);
    }, rest);
  }
}
