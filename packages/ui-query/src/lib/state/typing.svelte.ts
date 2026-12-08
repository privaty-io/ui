import type { FilterBarLabels } from "../config.js";
import { warn } from "../internal/warn.js";
import type { QuerySearchProps } from "./types.js";
import type { QueryValue } from "./value.svelte.js";

// One object for every read: a spread asks for it again for each prop.
function propsOf(typing: SearchTyping): QuerySearchProps {
  return {
    get value() {
      return typing.value;
    },
    get label() {
      return typing.label;
    },
    get placeholder() {
      return typing.label;
    },
    onvaluechange: (text) => {
      typing.type(text);
    },
    onvaluecommit: (text) => {
      typing.commit(text);
    },
    onkeydown: (event) => {
      if (event.key === "Enter") event.preventDefault();
    },
  };
}

/**
 * What a search field shows and does: the text being typed, which is written to the state once
 * the typing has stopped for a moment, and at once for `Enter` and the clear button.
 */
export class SearchTyping {
  readonly #state: QueryValue;
  readonly #delay: number;
  readonly #labels: () => FilterBarLabels;
  #draft = $state<string>();
  #waiting = $state(false);
  #timer: ReturnType<typeof setTimeout> | undefined;
  #warned = false;
  readonly #props: QuerySearchProps = propsOf(this);

  constructor(state: QueryValue, delay: number, labels: () => FilterBarLabels) {
    this.#state = state;
    this.#delay = delay;
    this.#labels = labels;
  }

  get props(): QuerySearchProps {
    if (this.#state.searchFields.length === 0 && !this.#warned) {
      this.#warned = true;
      warn("QueryState", "search(): the state has no search fields, and the field writes nothing.");
    }
    return this.#props;
  }

  get label(): string {
    return this.#labels().search;
  }

  // What the user typed, with its spaces, for as long as it is what the filter searches for:
  // a filter from elsewhere shows in the field, unless it is being typed in at that moment.
  get value(): string {
    const [draft, held] = [this.#draft, this.#state.searchText];
    return draft !== undefined && (this.#waiting || draft.trim() === held) ? draft : held;
  }

  type(text: string): void {
    if (this.#state.searchFields.length === 0) return;
    this.#draft = text;
    this.#waiting = true;
    clearTimeout(this.#timer);
    this.#timer = setTimeout(() => {
      this.#waiting = false;
      this.#state.seek(text, "search");
    }, this.#delay);
  }

  commit(text: string): void {
    if (this.#state.searchFields.length === 0) return;
    this.dispose();
    this.#draft = text;
    this.#state.seek(text, "search");
  }

  dispose(): void {
    clearTimeout(this.#timer);
    this.#waiting = false;
  }
}
