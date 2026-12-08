import type {
  FieldKind,
  FieldMetadata,
  OperatorName,
  OperatorShape,
  QueryMetadata,
} from "@privaty/query";
import { formatNumber, parseNumber } from "@privaty/ui";

// Which control the editor shows for the operand of a condition, and what that control holds
// while the condition is being written. The engine's metadata decides all of it: the shape of
// the operator first, then the kind of the field and whether its values are a closed set.

/** One value of a field, as a filter holds it. */
export type Scalar = string | number | boolean;

/**
 * The control for an operand. `none`: the operator is the whole condition. `choice` and
 * `choices`: among the field's allowed values. `tags`: several values, typed.
 */
export type ControlKind =
  | "none"
  | "text"
  | "number"
  | "boolean"
  | "date"
  | "choice"
  | "choices"
  | "tags";

/** What a value control holds. `null`: nothing yet. A list for `choices` and `tags`. */
export type DraftValue = Scalar | null | readonly Scalar[];

const byKind: Record<FieldKind, ControlKind> = {
  string: "text",
  number: "number",
  boolean: "boolean",
  date: "date",
};

/** The facts of one field, or nothing for a name the definition does not have. */
export function fieldOf(metadata: QueryMetadata, name: string): FieldMetadata | undefined {
  const fields: Partial<Record<string, FieldMetadata>> = metadata.fields;
  return fields[name];
}

/** The fields an editor offers: those asked for that can be filtered by, in that order. */
export function offered(metadata: QueryMetadata, asked?: readonly string[]): string[] {
  const names = asked ?? Object.keys(metadata.fields);
  return names.filter((name) => (fieldOf(metadata, name)?.operators.length ?? 0) > 0);
}

function shapeOf(field: FieldMetadata, operator: OperatorName): OperatorShape | undefined {
  return field.operators.find((granted) => granted.name === operator)?.shape;
}

export function controlOf(field: FieldMetadata | undefined, operator: OperatorName): ControlKind {
  const shape = field && shapeOf(field, operator);
  if (field === undefined || shape === undefined || shape === "flag") return "none";
  if (shape === "text") return "text";
  const closed = field.allowedValues !== undefined;
  if (shape === "list") return closed ? "choices" : "tags";
  return closed ? "choice" : byKind[field.kind];
}

/** What a control holds before anything is entered. A flag's operand is `true`. */
export function empty(control: ControlKind): DraftValue {
  if (control === "none") return true;
  if (control === "text") return "";
  return control === "choices" || control === "tags" ? [] : null;
}

/** Whether nothing was entered. The engine takes an empty string for a value; a person does not. */
export function blank(control: ControlKind, value: DraftValue): boolean {
  if (control === "none") return false;
  if (typeof value === "string") return value.trim() === "";
  return value === null || (typeof value === "object" && value.length === 0);
}

function isScalar(value: unknown): value is Scalar {
  return typeof value === "string" || typeof value === "number" || typeof value === "boolean";
}

function listOf(value: unknown): Scalar[] {
  if (!Array.isArray(value)) return [];
  const entries: unknown[] = value;
  return entries.filter((entry) => isScalar(entry));
}

// A tag is text. A number is written the way the locale writes one, without grouping, so that
// reading it back gives the same number.
function asTag(value: Scalar, locale: string | undefined): string {
  return typeof value === "number"
    ? formatNumber(value, { locale, useGrouping: false, maximumFractionDigits: 20 })
    : String(value);
}

/**
 * What a control shows for an operand: one that stands in the filter, or what another control
 * held a moment ago. What the control cannot hold is left out.
 */
export function shown(
  control: ControlKind,
  field: FieldMetadata | undefined,
  operand: unknown,
  locale: string | undefined,
): DraftValue {
  const allowed = field?.allowedValues ?? [];
  switch (control) {
    case "none":
      return true;
    case "text":
      return typeof operand === "string" ? operand : "";
    case "number":
      return typeof operand === "number" ? operand : null;
    case "boolean":
      return typeof operand === "boolean" ? operand : null;
    case "date":
      return typeof operand === "string" ? operand : null;
    case "choice":
      return isScalar(operand) && allowed.includes(operand) ? operand : null;
    case "choices":
      return listOf(operand).filter((entry) => allowed.includes(entry));
    case "tags":
      break;
  }
  return listOf(operand).map((entry) => asTag(entry, locale));
}

/** What stays in the value control as the field or the operator changes under it. */
export function kept(
  from: ControlKind,
  to: ControlKind,
  value: DraftValue,
  field: FieldMetadata | undefined,
  locale: string | undefined,
): DraftValue {
  return from === to ? shown(to, field, value, locale) : empty(to);
}

/** The number a tag stands for in a locale, or nothing where it is none. */
export function numberIn(tag: string, locale: string | undefined): number | null {
  return parseNumber(tag, { locale, useGrouping: false, maximumFractionDigits: 20 });
}

function read(tag: Scalar, kind: FieldKind | undefined, locale: string | undefined): Scalar {
  if (typeof tag !== "string") return tag;
  // What is no number stays text, and the engine refuses it by its own rule.
  if (kind === "number") return numberIn(tag, locale) ?? tag;
  if (kind === "boolean" && (tag === "true" || tag === "false")) return tag === "true";
  return tag;
}

/** The operand a draft stands for. Tags are text, and are read by the kind of their field. */
export function operandOf(
  control: ControlKind,
  field: FieldMetadata | undefined,
  value: DraftValue,
  locale: string | undefined,
): unknown {
  if (control !== "tags" || typeof value !== "object" || value === null) return value;
  return value.map((tag) => read(tag, field?.kind, locale));
}

/**
 * Whether a `keydown` came from where a value is typed: `Enter` applies from there. A chooser
 * keeps the key for itself, and so does a tags input that had a draft, which it has made a tag
 * of by now and marked the key as handled.
 */
export function typedInto(control: ControlKind, event: KeyboardEvent): boolean {
  const { target } = event;
  if (control === "date") {
    return target instanceof HTMLElement && target.closest("[data-segment]") !== null;
  }
  if (!(target instanceof HTMLInputElement)) return false;
  if (control === "tags") return !event.defaultPrevented;
  return control === "text" || control === "number";
}
