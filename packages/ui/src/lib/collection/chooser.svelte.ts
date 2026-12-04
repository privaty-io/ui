import { untrack } from "svelte";
import { announce } from "../announcer/announcer.js";
import { targetOf } from "../field/target.js";
import { focusQuietly } from "../focus-scope/focus.js";
import { Overlay } from "../layers/overlay.svelte.js";
import type { CloseReason } from "../layers/types.js";
import { presentationFor } from "../presentation/viewport.svelte.js";
import type { Presentation } from "../types.js";
import { closedKey, type KeyTarget, openKey } from "./chooser-keys.js";
import { narrow, type OptionFilter } from "./filter.js";
import { ListState } from "./list-state.svelte.js";
import { firstEnabled } from "./navigation.js";
import type { Collection, CollectionItem } from "./options.js";
import type { OptionItem, OptionValue } from "./types.js";

// What the choosers with a popup list share: `Select` and `MultiSelect`. The list opens
// beside the box or as a sheet, one row of it is active, and the keys are the same wherever
// the keyboard is: on the trigger, in the search field, or on the list itself in a sheet. A
// chooser creates one `Chooser`, puts its handlers on its trigger, and renders `ChooserPopup`.

// How long a search has to rest before the number of matches is said.
const settle = 500;

export interface ChooserOptions<V extends OptionValue, O extends OptionItem<OptionValue>> {
  /** The id of the field. The ids of the popup and the list start with it. */
  id: () => string;
  collection: () => Collection<V, O>;
  /** Whether it may open: not while it is read-only or disabled. */
  usable: () => boolean;
  /** The option the highlight starts on as the list opens. */
  from: () => V | null;
  /** A row was chosen, with a key or a press. */
  choose: (item: CollectionItem<V, O>) => void;
  /** `Backspace` or `Delete` on the trigger while the list is closed, with the key. */
  erase: (key: string) => void;
  /**
   * Several can be chosen. `Tab` and `Alt+ArrowUp` then only close: what was chosen is already
   * the value. Default: one.
   */
  multiple?: () => boolean;
  searchable: () => boolean;
  query: () => string;
  /** Writes the bindable `query`. */
  writeQuery: (query: string) => void;
  onquerychange: () => ((query: string, detail: Record<string, never>) => void) | undefined;
  filter: () => OptionFilter<O> | undefined;
  /** Options are on their way: nothing is said about how many match. */
  loading: () => boolean;
  /** The announcement of how many options a search has left. */
  matches: () => (count: number) => string;
  /** Whether a footer is rendered: `Tab` then goes into it. */
  footer: () => boolean;
  presentation: () => Presentation | undefined;
  open: () => boolean;
  /** Writes the bindable `open`. A function binding may refuse. */
  write: (open: boolean) => void;
  onopenchange: () => ((open: boolean, detail: { reason: never }) => void) | undefined;
  closeOnEscape: () => boolean | undefined;
  closeOnOutsidePress: () => boolean | undefined;
  closeOnFocusOut: () => boolean | undefined;
  keepMounted: () => boolean | undefined;
}

export class Chooser<V extends OptionValue, O extends OptionItem<OptionValue>> {
  readonly overlay: Overlay;
  readonly list: ListState<V, O>;
  /** The search field. Written by the popup. */
  search = $state.raw<HTMLInputElement | null>(null);
  readonly #options: ChooserOptions<V, O>;
  // What the list does as it opens, after it has started on the chosen option.
  #entering: (() => void) | null = null;
  #byKey = false;

  /** The options as the list shows them: what the search has left. */
  readonly shown = $derived.by(() => {
    const options = this.#options;
    return narrow(
      options.collection(),
      options.searchable() ? options.query() : "",
      options.filter(),
    );
  });

  /** Create it while the component initializes. */
  constructor(options: ChooserOptions<V, O>) {
    this.#options = options;
    this.list = new ListState({ items: () => this.shown.items, id: () => `${options.id()}-list` });
    const overlay: Overlay = new Overlay({
      kind: () => (presentationFor(options.presentation()) === "sheet" ? "modal" : "popup"),
      id: () => this.popupId,
      popup: "listbox",
      open: options.open,
      write: options.write,
      onopenchange: options.onopenchange,
      closeOnEscape: () => options.closeOnEscape() ?? true,
      closeOnOutsidePress: () => options.closeOnOutsidePress() ?? true,
      closeOnFocusOut: () => options.closeOnFocusOut() ?? true,
      // Beside the box the keyboard stays on the trigger. A sheet takes focus, and a search
      // field always does: typing is the point of it.
      initialFocus: () => {
        if (options.searchable()) return () => this.search;
        return overlay.modal ? () => targetOf(document, this.list.id) : "none";
      },
      keepMounted: () => options.keepMounted() ?? false,
    });
    this.overlay = overlay;
    this.#follow();
    this.#announce();
  }

  get popupId(): string {
    return `${this.#options.id()}-popup`;
  }

  get searchable(): boolean {
    return this.#options.searchable();
  }

  /** Whether the list is open as a sheet. */
  get sheet(): boolean {
    return this.overlay.modal;
  }

  #follow(): void {
    const options = this.#options;
    const { overlay, list } = this;
    // The highlight is placed once the list is in the page, whichever way it was opened.
    $effect(() => {
      if (!options.open() || !overlay.surface) return;
      untrack(() => {
        list.start(options.from(), this.#byKey);
        this.#entering?.();
        this.#entering = null;
        this.#byKey = false;
      });
    });
    $effect(() => {
      if (options.open()) return;
      untrack(() => {
        this.setQuery("");
      });
    });
    // Options that arrive for a search: the first of them is the match, until a key has moved.
    $effect(() => {
      const { items } = this.shown;
      untrack(() => {
        const searching = options.open() && options.searchable() && options.query() !== "";
        if (searching && !list.moved) list.activate(firstEnabled(items));
      });
    });
    $effect(() => {
      if (options.open() && !options.usable()) untrack(() => overlay.request(false, null));
    });
  }

  #announce(): void {
    const options = this.#options;
    $effect((): (() => void) | undefined => {
      const count = this.shown.items.length;
      const searching = options.open() && options.searchable() && options.query().trim() !== "";
      if (!searching || options.loading()) return undefined;
      const timer = setTimeout(() => {
        announce(options.matches()(count));
      }, settle);
      return () => {
        clearTimeout(timer);
      };
    });
  }

  /** Writes the search text as the user changed it. The first match becomes the active row. */
  setQuery = (query: string): void => {
    const options = this.#options;
    if (query === options.query()) return;
    options.writeQuery(query);
    options.onquerychange()?.(query, {});
    this.list.narrowed();
  };

  /** A row was chosen: for a press on it. */
  choose = (item: CollectionItem<V, O>): void => {
    this.#options.choose(item);
  };

  /** Closes the list, for a cause the user gave. */
  close(reason: CloseReason): void {
    this.overlay.request(false, reason);
  }

  /** For `click` on the trigger. */
  press = (): void => {
    if (!this.#options.usable()) return;
    const { trigger } = this.overlay;
    // Safari focuses no button for a press, and the keys are the trigger's.
    if (trigger && document.activeElement !== trigger) focusQuietly(trigger);
    this.overlay.request(!this.#options.open(), "trigger");
  };

  /** For `keydown` on the trigger. */
  triggerKey = (event: KeyboardEvent): void => {
    if (!this.#options.usable() || event.isComposing) return;
    if (this.#options.open()) openKey(this.#keys, event, "trigger");
    else closedKey(this.#keys, event);
  };

  /**
   * For `keyup` on the trigger: a button is pressed by the space bar as it is let go, and the
   * key was this component's when it went down.
   */
  triggerKeyUp = (event: KeyboardEvent): void => {
    if (event.key === " ") event.preventDefault();
  };

  /** For `keydown` in the search field. */
  searchKey = (event: KeyboardEvent): void => {
    if (event.isComposing) return;
    if (event.key === "Escape" && this.#options.query() !== "") {
      // Marked as used: the list closes on the next press, not on this one.
      event.preventDefault();
      this.setQuery("");
      return;
    }
    openKey(this.#keys, event, "search");
  };

  /** For `keydown` on the list, where it has focus itself: in a sheet with no search field. */
  listKey = (event: KeyboardEvent): void => {
    if (!event.isComposing) openKey(this.#keys, event, "list");
  };

  // What the keys work on, as it stands when a key comes.
  get #keys(): KeyTarget<V, O> {
    const options = this.#options;
    return {
      list: this.list,
      overlay: this.overlay,
      search: this.search,
      searchable: options.searchable(),
      footer: options.footer(),
      multiple: options.multiple?.() ?? false,
      choose: options.choose,
      erase: options.erase,
      setQuery: this.setQuery,
      openWith: (event, entering) => {
        event.preventDefault();
        this.#entering = entering;
        this.#byKey = true;
        if (this.overlay.request(true, "trigger")) return;
        this.#entering = null;
        this.#byKey = false;
      },
    };
  }
}
