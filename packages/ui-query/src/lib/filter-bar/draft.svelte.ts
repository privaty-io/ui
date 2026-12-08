import type { Condition, OperatorName, QueryMetadata } from "@privaty/query";
import type { FilterBarLabels } from "../config.js";
import type { AnyQueryState } from "../state/types.js";
import {
  blank,
  controlOf,
  empty,
  fieldOf,
  kept,
  operandOf,
  shown,
  type DraftValue,
} from "./controls.js";

export interface DraftOptions {
  queryState: () => AnyQueryState;
  /** The place of the chip that is edited. `null`: a new condition. Read once, as it is made. */
  index: () => number | null;
  /** The fields the editor offers, in order. A new condition starts with the first. */
  fields: () => readonly string[];
  labels: () => FilterBarLabels;
  locale: () => string | undefined;
}

/**
 * The condition an open editor is writing: the one thing a filter bar holds that the state
 * does not. It is made as the editor opens and gone as it closes, so nothing of one edit is in
 * the next.
 */
export class Draft {
  readonly #options: DraftOptions;
  readonly #index: number | null;

  field = $state("");
  operator = $state<OperatorName>("eq");
  value = $state.raw<DraftValue>(null);
  /** What is wrong with the value. The value control says it. */
  message = $state<string | null>(null);

  readonly facts = $derived.by(() => fieldOf(this.#metadata, this.field));
  readonly control = $derived.by(() => controlOf(this.facts, this.operator));

  constructor(options: DraftOptions) {
    this.#options = options;
    this.#index = options.index();
    const entry = this.#index === null ? undefined : options.queryState().entries.at(this.#index);
    if (entry?.kind === "condition") this.#take(entry.condition);
    else this.#start(options.fields().at(0) ?? "");
  }

  get #metadata(): QueryMetadata {
    return this.#options.queryState().definition;
  }

  #take(condition: Condition): void {
    this.field = condition.field;
    this.operator = condition.operator;
    this.value = shown(this.control, this.facts, condition.value, this.#options.locale());
  }

  // A new condition: the first field offered and the first operator it grants, so that the
  // common case is a press, a value and Enter.
  #start(field: string): void {
    this.field = field;
    this.operator = this.facts?.operators.at(0)?.name ?? this.operator;
    this.value = empty(this.control);
  }

  /** Another field: the operator stays where the field grants it, and the value where it fits. */
  setField(field: string): void {
    const before = this.control;
    const granted = fieldOf(this.#metadata, field)?.operators ?? [];
    const stays = granted.some((operator) => operator.name === this.operator);
    this.field = field;
    this.operator = stays ? this.operator : (granted.at(0)?.name ?? this.operator);
    this.#carry(before);
  }

  setOperator(operator: OperatorName): void {
    const before = this.control;
    this.operator = operator;
    this.#carry(before);
  }

  write(value: DraftValue): void {
    this.value = value;
    this.message = null;
  }

  #carry(before: typeof this.control): void {
    // Before anything was entered there is nothing to carry: `null` is no text.
    this.value =
      this.value === null
        ? empty(this.control)
        : kept(before, this.control, this.value, this.facts, this.#options.locale());
    this.message = null;
  }

  /**
   * Writes the condition to the state. A value left empty is refused here, and whatever the
   * engine refuses by the state: nothing is written then, and `message` says why.
   */
  apply(): boolean {
    const { control } = this;
    const labels = this.#options.labels();
    if (blank(control, this.value)) {
      this.message = labels.missingValue;
      return false;
    }
    const condition: Condition = {
      field: this.field,
      operator: this.operator,
      value: operandOf(control, this.facts, this.value, this.#options.locale()),
    };
    const state = this.#options.queryState();
    const index = this.#index;
    const [issue] =
      index === null ? state.addCondition(condition) : state.replaceCondition(index, condition);
    if (issue === undefined) return true;
    this.message = labels.issue(issue);
    return false;
  }
}
