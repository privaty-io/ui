import type { Condition, FieldMetadata, OperatorName, QueryMetadata } from "@privaty/query";
import { formatDate, formatNumber } from "@privaty/ui";
import type { FilterBarLabels } from "../config.js";
import { fieldOf, type Scalar } from "./controls.js";

// The words of a filter: what a chip says, and what the editor's options are called. Every
// function is handed the locale, since a chip is worded again after a change, in a handler.

/** What a bar is told about wording by its props and its config. */
export interface Wording {
  metadata: QueryMetadata;
  labels: FilterBarLabels;
  locale: string | undefined;
  fieldLabels?: Partial<Record<string, string>>;
  formatValue?: (field: string, value: Scalar) => string | undefined;
}

export function fieldText(wording: Wording, field: string): string {
  return wording.fieldLabels?.[field] ?? field;
}

/** An operator in words. A date field has words of its own for some: "is after". */
export function operatorText(
  labels: FilterBarLabels,
  field: FieldMetadata | undefined,
  operator: OperatorName,
): string {
  const dated = field?.kind === "date" ? labels.operatorsForDates[operator] : undefined;
  return dated ?? labels.operators[operator];
}

/** One value as a chip and an option show it. */
export function valueText(wording: Wording, field: string, value: Scalar): string {
  const own = wording.formatValue?.(field, value);
  if (own !== undefined) return own;
  const { labels, locale } = wording;
  if (typeof value === "boolean") return value ? labels.true : labels.false;
  if (typeof value === "number") return formatNumber(value, { locale });
  const dated = fieldOf(wording.metadata, field)?.kind === "date";
  // What is no date after all is shown as it is written.
  return (dated && formatDate(value, { locale })) || value;
}

function isScalar(value: unknown): value is Scalar {
  return typeof value === "string" || typeof value === "number" || typeof value === "boolean";
}

function operandText(wording: Wording, field: string, operand: unknown): string {
  const values: unknown[] = Array.isArray(operand) ? operand : [operand];
  return values
    .filter((value) => isScalar(value))
    .map((value) => valueText(wording, field, value))
    .join(", ");
}

/** What a chip says: the field, the operator in words, and the value where there is one. */
export function conditionText(wording: Wording, condition: Condition): string {
  const facts = fieldOf(wording.metadata, condition.field);
  const shape = facts?.operators.find((granted) => granted.name === condition.operator)?.shape;
  const words = [
    fieldText(wording, condition.field),
    operatorText(wording.labels, facts, condition.operator),
  ];
  if (shape !== "flag") words.push(operandText(wording, condition.field, condition.value));
  return words.filter((word) => word !== "").join(" ");
}
