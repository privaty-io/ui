import { untrack } from "svelte";
import { announce } from "../announcer/announcer.js";
import { narrow } from "../collection/filter.js";
import { ListState } from "../collection/list-state.svelte.js";
import type { PopupSource } from "../collection/listbox.js";
import type { CollectionItem } from "../collection/options.js";
import type { OptionItem, OptionValue } from "../collection/types.js";
import { focusQuietly } from "../focus-scope/focus.js";
import { Overlay } from "../layers/overlay.svelte.js";
import type { CloseReason } from "../layers/types.js";
import { presentationFor } from "../presentation/viewport.svelte.js";
import { fieldKey, type KeyTarget, openKey, type Opening } from "./combo-keys.js";
import type { ComboOptions } from "./combo-options.js";
import { ComboText } from "./combo-text.svelte.js";
import { watchLeaving } from "../field/leaving.svelte.js";

// What a `Combobox` does with its list: when it opens and what it then shows, where its
// highlight is, and when the text is settled. The list is the one every chooser has, drawn by
// `ChooserPopup`; the text and the value are a `ComboText`.

// How long the text has to rest before the number of matches is said.
const rest = 500;

export class Combo<V extends OptionValue, O extends OptionItem<OptionValue>> implements PopupSource<
  V,
  O
> {
  readonly overlay: Overlay;
  readonly list: ListState<V, O>;
  /** The field of the sheet. Written by the popup. */
  search = $state.raw<HTMLInputElement | null>(null);
  readonly #options: ComboOptions<V, O>;
  readonly #text: ComboText<V, O>;
  // Whether what is typed narrows the list. Not in one that opened in full.
  #narrowing = $state(false);
  // The user is typing: a list that closed with nothing to suggest comes back when it has.
  #suggesting = false;
  #opening: Opening = "press";

  /** The options as the list shows them. */
  readonly shown = $derived.by(() => {
    const options = this.#options;
    return narrow(options.collection(), this.narrowedBy, options.filter());
  });

  /** Create it while the component initializes. */
  constructor(options: ComboOptions<V, O>) {
    this.#options = options;
    this.#text = new ComboText(options);
    this.#narrowing = this.#text.early;
    this.list = new ListState({
      items: () => this.shown.items,
      id: () => `${options.id()}-list`,
      // With free text no row is active unless the user went to it: Enter takes the text.
      refill: () => !options.freeText(),
    });
    const overlay: Overlay = new Overlay({
      kind: () => (this.compact ? "modal" : "popup"),
      id: () => this.popupId,
      popup: "listbox",
      open: options.open,
      write: options.write,
      onopenchange: () => this.#changed,
      box: () => this.#box,
      closeOnEscape: () => options.closeOnEscape() ?? true,
      closeOnOutsidePress: () => options.closeOnOutsidePress() ?? true,
      closeOnFocusOut: () => options.closeOnFocusOut() ?? true,
      // Beside the box the keyboard stays in the field. A sheet has one of its own.
      initialFocus: () => (overlay.modal ? () => this.search : "none"),
      keepMounted: () => options.keepMounted() ?? false,
    });
    this.overlay = overlay;
    this.#follow();
    watchLeaving({
      root: options.root,
      own: () => [this.#box, overlay.surface],
      // A sheet settles as it closes: the typing is in it.
      settle: () => {
        if (!(this.sheet && options.open())) this.settle();
      },
    });
    this.#announce();
  }

  get popupId(): string {
    return `${this.#options.id()}-popup`;
  }

  /** Whether the list is open as a sheet. */
  get sheet(): boolean {
    return this.overlay.modal;
  }

  /** A sheet has the field that is typed into. */
  get searchable(): boolean {
    return this.sheet;
  }

  /** Whether the list would open as a sheet now: the field in the page then takes no text. */
  get compact(): boolean {
    return presentationFor(this.#options.presentation()) === "sheet";
  }

  /** What the list is narrowed by: what was typed since it opened. */
  get narrowedBy(): string {
    return this.#narrowing ? this.#options.query() : "";
  }

  get #box(): Element | null {
    return this.#options.input()?.closest("[data-ui$='.control']") ?? null;
  }

  #follow(): void {
    const options = this.#options;
    const { overlay } = this;
    $effect(() => {
      if (!options.open() || !overlay.surface) return;
      untrack(() => {
        this.#entered(this.#opening);
        this.#opening = "press";
      });
    });
    $effect(() => {
      const nothing = this.shown.items.length === 0 && !options.loading();
      untrack(() => {
        this.#listed(nothing);
      });
    });
    $effect(() => {
      if (options.open() && !options.usable()) untrack(() => overlay.request(false, null));
    });
  }

  // The list is in the page: the highlight goes where the way it opened puts it.
  #entered(how: Opening): void {
    const { list, search } = this;
    const chosen = this.#options.value();
    list.start(how === "typed" ? null : chosen, how !== "press");
    const listed = list.items.some((item) => item.key === chosen && !item.disabled);
    if (how === "typed") this.#highlight();
    else if (how === "up") list.last();
    else if (how === "press" && !listed) list.activate(-1);
    // The sheet's field starts with its text selected, to be typed over. What was typed on
    // the way in is not.
    if (search && how === "typed")
      search.setSelectionRange(search.value.length, search.value.length);
    else search?.select();
  }

  // After the list was narrowed: the best match is the active row, so that Enter takes it.
  // Not in an empty field, and not where Enter has to be able to mean the text as typed.
  #highlight(): void {
    const options = this.#options;
    this.list.narrowed(!options.freeText() && options.query().trim() !== "");
  }

  // The options changed: for what was typed, or because they arrived.
  #listed(nothing: boolean): void {
    const options = this.#options;
    const open = options.open();
    if (open && this.#narrowing && !this.list.moved) this.#highlight();
    if (!options.freeText() || this.compact) return;
    // Where any text will do, a list with nothing in it has nothing to say.
    if (open && nothing) this.overlay.request(false, null);
    else if (!open && !nothing && this.#suggesting) this.#openWith("typed");
  }

  // The text is settled when the list closes because the user went elsewhere, and whenever a
  // sheet closes: the typing was in it. Escape and the chevron leave focus in the field.
  readonly #changed = (open: boolean, detail: { reason: CloseReason }): void => {
    const left = detail.reason === "outside-press" || detail.reason === "focus-out";
    if (!open) this.#suggesting = false;
    if (!open && (this.sheet || left)) this.settle();
    this.#options.onopenchange()?.(open, detail);
  };

  #announce(): void {
    const options = this.#options;
    $effect((): (() => void) | undefined => {
      const count = this.shown.items.length;
      const typed = options.open() && this.narrowedBy.trim() !== "";
      if (!typed || options.loading()) return undefined;
      const timer = setTimeout(() => {
        announce(options.matches()(count));
      }, rest);
      return () => {
        clearTimeout(timer);
      };
    });
  }

  #openWith(how: Opening): void {
    if (!this.#options.usable()) return;
    if (how !== "typed") this.#narrowing = false;
    this.#opening = how;
    if (!this.overlay.request(true, "trigger")) this.#opening = "press";
  }

  /** For `input` in the field, and in the sheet's: the user changed the text. */
  edited = (text: string): void => {
    const options = this.#options;
    this.#text.write(text, "input");
    this.#narrowing = true;
    this.#suggesting = true;
    if (options.open()) {
      this.#highlight();
      return;
    }
    const nothing = this.shown.items.length === 0 && !options.loading();
    if (this.compact || !(options.freeText() && nothing)) this.#openWith("typed");
  };

  /** The same, for the popup. */
  setQuery = this.edited;

  /**
   * For `beforeinput` in the field of the box. Where the list is a sheet the field takes no
   * text: what is typed or pasted opens the sheet and is the first text in its field.
   */
  guard = (event: InputEvent): void => {
    if (!this.compact) return;
    event.preventDefault();
    const text = event.data ?? event.dataTransfer?.getData("text/plain") ?? "";
    if (event.inputType.startsWith("insert") && text !== "") this.edited(text);
  };

  /** For `click` on the field, after a press that began on it: a label passes its click on. */
  press = (): void => {
    if (!this.#options.open()) this.#openWith("press");
  };

  /** For the chevron. */
  toggle = (): void => {
    const options = this.#options;
    if (options.open()) this.overlay.request(false, "trigger");
    else this.#openWith("press");
    const input = options.input();
    if (input && !this.compact && document.activeElement !== input) focusQuietly(input);
  };

  /** For the clear buttons: no value, an empty field, and focus in it. */
  clear = (): void => {
    const options = this.#options;
    this.#text.empty();
    if (options.open()) this.list.narrowed(false);
    const field = this.sheet && options.open() ? this.search : options.input();
    if (field && document.activeElement !== field) focusQuietly(field);
  };

  /** A row was chosen, with Enter or a press. */
  choose = (item: CollectionItem<V, O>): void => {
    this.#text.take(item);
    this.overlay.request(false, "select");
  };

  /** The user is done with the text: it becomes a value, or gives way to the value's label. */
  settle = (): void => {
    this.#suggesting = false;
    this.#text.settle();
  };

  /** For `keydown` in the field of the box. */
  fieldKey = (event: KeyboardEvent): void => {
    if (this.#options.usable()) fieldKey(this.#keys, event);
  };

  /** For `keydown` in the field of the sheet. */
  searchKey = (event: KeyboardEvent): void => {
    if (!event.isComposing) openKey(this.#keys, event);
  };

  /** The list never has the keyboard: the sheet has a field. */
  listKey = (): void => undefined;

  get #keys(): KeyTarget<V, O> {
    return {
      list: this.list,
      open: this.#options.open(),
      compact: this.compact,
      openWith: (how) => {
        this.#openWith(how);
      },
      close: (reason) => {
        this.overlay.request(false, reason);
      },
      choose: this.choose,
      settle: this.settle,
    };
  }
}
