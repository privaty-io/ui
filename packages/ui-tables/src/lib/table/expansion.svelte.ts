import type { Key } from "@privaty/ui";
import type { TableController } from "../controller/controller.svelte.js";
import type { Held } from "./order.svelte.js";
import type { TableProps } from "./types.js";

export interface ExpansionOptions {
  expanded: Held<Key[]>;
  controller: () => TableController | undefined;
  changed: () => TableProps<unknown>["onexpandedchange"];
}

const none: readonly Key[] = [];

/** Which rows have their detail open: where that is held, and what a toggle writes. */
export class TableExpansion {
  readonly #given: ExpansionOptions;

  constructor(given: ExpansionOptions) {
    this.#given = given;
  }

  /** The open rows, by key. One that no row on screen has is kept, and opens nothing. */
  readonly keys: readonly Key[] = $derived.by(
    () => this.#given.expanded.get() ?? this.#given.controller()?.expanded ?? none,
  );
  readonly #open: ReadonlySet<Key> = $derived(new Set(this.keys));

  /** A row without a key of its own has no detail to open. */
  has(key: Key | undefined): boolean {
    return key !== undefined && this.#open.has(key);
  }

  /** A press on a row's toggle. */
  toggle(key: Key): void {
    const expanded = !this.has(key);
    const keys = expanded ? [...this.keys, key] : this.keys.filter((other) => other !== key);
    const { expanded: held, controller } = this.#given;
    const own = controller();
    // A prop that was given wins over the controller, for that prop alone.
    if (held.get() === undefined && own) own.expanded = keys;
    else held.set(keys);
    this.#given.changed()?.(keys, { key, expanded });
  }
}
