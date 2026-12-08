import type { FieldKind } from "./operators.js";

/** Whether a text is no longer than `cap`, counted in Unicode code points. */
export function within(text: string, cap: number): boolean {
  // A code point is one or two code units, so a text of few enough units is short enough.
  if (text.length <= cap) return true;
  let count = 0;
  for (const _ of text) {
    count += 1;
    if (count > cap) return false;
  }
  return true;
}

const dateForm = /^(?<year>\d{4})-(?<month>\d{2})-(?<day>\d{2})$/u;
const monthLengths = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

function daysIn(year: number, month: number): number {
  const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  return month === 2 && leap ? 29 : (monthLengths.at(month - 1) ?? 0);
}

/** A calendar date that exists, `YYYY-MM-DD`, with a year from 0100 to 9999. */
export function isDate(value: unknown): value is string {
  if (typeof value !== "string") return false;
  const parts = dateForm.exec(value)?.groups;
  if (parts === undefined) return false;
  const [year, month, day] = [Number(parts.year), Number(parts.month), Number(parts.day)];
  return year >= 100 && month >= 1 && month <= 12 && day >= 1 && day <= daysIn(year, month);
}

/** Whether a value is one of the kind, as the wire format has it. String length is not asked. */
export function isValueOf(kind: FieldKind, value: unknown): boolean {
  if (kind === "string") return typeof value === "string";
  if (kind === "number") return typeof value === "number" && Number.isFinite(value);
  if (kind === "boolean") return typeof value === "boolean";
  return isDate(value);
}

const identifier = /^[A-Za-z][A-Za-z0-9_]{0,63}$/u;
const reserved = new Set(["and", "or", "not"]);

export function isFieldName(name: string): boolean {
  return identifier.test(name) && !reserved.has(name);
}

/** A pattern of `like` is well formed unless it ends in a backslash that escapes nothing. */
export function isPattern(text: string): boolean {
  let escaped = false;
  for (const character of text) escaped = !escaped && character === "\\";
  return !escaped;
}

export function isRecord(value: unknown): value is Readonly<Record<string, unknown>> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * The members of an object that are there. One whose value is `undefined` is absent, as it is
 * once the object has been written as JSON.
 */
export function membersOf(value: Readonly<Record<string, unknown>>): [string, unknown][] {
  return Object.entries(value).filter(([, member]) => member !== undefined);
}
