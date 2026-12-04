import { tick, untrack } from "svelte";
import { targetOf } from "../field/target.js";
import { revealIn } from "../layers/keyboard.js";
import { firstEnabled, lastEnabled, pageFrom, stepFrom } from "./navigation.js";
import type { CollectionItem } from "./options.js";
import { Typeahead } from "./typeahead.js";
import type { OptionItem, OptionValue } from "./types.js";

// Moving through a list that focus does not enter: one item is active, the keyboard moves
// that, and the element that has focus says which it is with `aria-activedescendant`. The
// popups of `Select`, `MultiSelect` and `Combobox` work this way.

export interface ListOptions<V extends OptionValue, O extends OptionItem<OptionValue>> {
  /** The items as they are listed now: what a search has left of them. */
  items: () => readonly CollectionItem<V, O>[];
  /** The id of the list. The ids of its options start with it. */
  id: () => string;
  /** Past the last item comes the first. Default false: a listbox stops at its ends. */
  wrap?: boolean;
  /**
   * Whether an item that leaves hands the highlight to the first one. Default true. False
   * where no item may be active unless the user went to it: a field that takes free text.
   */
  refill?: () => boolean;
}

export class ListState<V extends OptionValue, O extends OptionItem<OptionValue>> {
  readonly #options: ListOptions<V, O>;
  readonly #typeahead = new Typeahead();
  #active = $state.raw<V | null>(null);
  /**
   * Whether the user put the highlight where it is, with a key or by typing ahead. A list
   * that narrows moves it without being asked, and says so by setting this back.
   */
  moved = false;
  #keyboard = $state(false);
  // Where the pointer last was. A list that scrolls under a resting pointer moves nothing.
  #pointer: [number, number] | null = null;

  /** Create it while the component initializes. */
  constructor(options: ListOptions<V, O>) {
    this.#options = options;
    // An item that leaves the list hands the highlight on, and one that stays keeps it.
    $effect(() => {
      const items = options.items();
      untrack(() => {
        const key = this.#active;
        if (key === null || items.some((item) => item.key === key)) return;
        this.activate(options.refill?.() === false ? -1 : firstEnabled(items), false);
      });
    });
  }

  /** Whether a key put the highlight where it is, and no pointer: it then shows its ring. */
  get keyboard(): boolean {
    return this.#keyboard;
  }

  get id(): string {
    return this.#options.id();
  }

  get items(): readonly CollectionItem<V, O>[] {
    return this.#options.items();
  }

  /** The place of the active item, or -1. */
  get index(): number {
    const key = this.#active;
    return key === null ? -1 : this.items.findIndex((item) => item.key === key);
  }

  get item(): CollectionItem<V, O> | undefined {
    return this.items[this.index];
  }

  /** The id of the active item's element, for `aria-activedescendant`. */
  get activeId(): string | undefined {
    const { item } = this;
    return item ? this.optionId(item) : undefined;
  }

  optionId(item: { index: number }): string {
    return `${this.id}-option-${String(item.index)}`;
  }

  isActive(item: { key: V }): boolean {
    return item.key === this.#active;
  }

  /** Makes the item at `index` the active one, and shows it. -1: none is. */
  activate(index: number, show = true): void {
    const item = index === -1 ? undefined : this.items.at(index);
    this.#active = item ? item.key : null;
    if (item && show) this.reveal();
  }

  /**
   * The item with this key where it is listed and enabled, else the first enabled one: for a
   * list that opens. `keyboard` says whether a key opened it.
   */
  start(key: V | null, keyboard = false): void {
    const { items } = this;
    const index = key === null ? -1 : items.findIndex((item) => item.key === key && !item.disabled);
    this.moved = false;
    this.#keyboard = keyboard;
    this.#pointer = null;
    this.#typeahead.reset();
    this.activate(index === -1 ? firstEnabled(items) : index);
  }

  first(): void {
    this.activate(firstEnabled(this.items));
  }

  last(): void {
    this.activate(lastEnabled(this.items));
  }

  /**
   * The list was narrowed by what was typed: the first item is the active one. With `first`
   * off none is, until the user goes to one.
   */
  narrowed(first = true): void {
    this.moved = false;
    this.#keyboard = true;
    this.activate(first ? firstEnabled(this.items) : -1);
  }

  /** Scrolls the active item into view, by as little as shows it, once it is in the page. */
  reveal(): void {
    void tick().then(() => {
      const id = this.activeId;
      const element = id === undefined ? null : targetOf(document, id);
      const within = element?.closest<HTMLElement>("[popover]");
      if (element && within) revealIn(within, element);
    });
  }

  /**
   * A key that moves through the list: the arrows, the page keys, and `Home` and `End` unless
   * `ends` is off, as it is in a text field, where those two move the cursor. Returns whether
   * the key was one of them.
   */
  move(event: KeyboardEvent, ends = true): boolean {
    if (event.altKey || event.ctrlKey || event.metaKey) return false;
    const { items, index } = this;
    const wrap = this.#options.wrap === true;
    const targets: Record<string, (() => number) | undefined> = {
      ArrowDown: () => stepFrom(items, index, 1, wrap),
      ArrowUp: () => stepFrom(items, index, -1, wrap),
      PageDown: () => pageFrom(items, index, 1),
      PageUp: () => pageFrom(items, index, -1),
      Home: ends ? () => firstEnabled(items) : undefined,
      End: ends ? () => lastEnabled(items) : undefined,
    };
    const target = targets[event.key];
    if (!target) return false;
    event.preventDefault();
    this.moved = true;
    this.#keyboard = true;
    this.activate(target());
    return true;
  }

  /** Whether a search is being typed ahead: a space then belongs to it. */
  get typing(): boolean {
    return this.#typeahead.typing();
  }

  /** A typed character. Returns whether it led to an item. */
  type(character: string): boolean {
    const index = this.#typeahead.type(character, this.items, this.index);
    if (index === -1) return false;
    this.moved = true;
    this.#keyboard = true;
    this.activate(index);
    return true;
  }

  /** For `pointermove` on an item: a pointer that moves over it makes it active. */
  hover(item: CollectionItem<V, O>, event: PointerEvent): void {
    const [x, y] = this.#pointer ?? [Number.NaN, Number.NaN];
    this.#pointer = [event.clientX, event.clientY];
    const rested = x === event.clientX && y === event.clientY;
    if (event.pointerType === "touch" || rested || item.disabled) return;
    this.#keyboard = false;
    this.#active = item.key;
  }
}
