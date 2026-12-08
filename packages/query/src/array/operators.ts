import { likeMatcher } from "./pattern.js";
import { type Held, order } from "./read.js";

/** A test of a value that is there. A field that holds null never reaches one. */
export type Test = (value: Exclude<Held, null>) => boolean;

/** Makes the test of one operator for its operand. `insensitive`: fragments ignore case. */
type Make = (operand: unknown, insensitive: boolean) => Test;

function listOf(operand: unknown): Set<unknown> {
  if (!Array.isArray(operand))
    throw new TypeError("arrayQuery: a list operator was given no list.");
  const entries: unknown[] = operand;
  return new Set(entries);
}

function textOf(operand: unknown): string {
  if (typeof operand !== "string") {
    throw new TypeError("arrayQuery: a text operator was given no text.");
  }
  return operand;
}

// Every character of a fragment stands for itself: there is nothing to escape here.
function fragment(found: (value: string, text: string) => boolean): Make {
  return (operand, insensitive) => {
    const text = insensitive ? textOf(operand).toLowerCase() : textOf(operand);
    return (value) =>
      typeof value === "string" && found(insensitive ? value.toLowerCase() : value, text);
  };
}

function pattern(lower: boolean): Make {
  return (operand) => {
    const matches = likeMatcher(lower ? textOf(operand).toLowerCase() : textOf(operand));
    return (value) => typeof value === "string" && matches(lower ? value.toLowerCase() : value);
  };
}

/**
 * What each operator means for a value that is there, by wire name. A map, so that a name a
 * query was never allowed to hold (`constructor`) finds nothing.
 */
export const tests: ReadonlyMap<string, Make> = new Map<string, Make>([
  ["eq", (operand) => (value) => value === operand],
  ["ne", (operand) => (value) => value !== operand],
  ["gt", (operand) => (value) => order(value, operand) > 0],
  ["gte", (operand) => (value) => order(value, operand) >= 0],
  ["lt", (operand) => (value) => order(value, operand) < 0],
  ["lte", (operand) => (value) => order(value, operand) <= 0],
  [
    "in",
    (operand) => {
      const among = listOf(operand);
      return (value) => among.has(value);
    },
  ],
  [
    "notIn",
    (operand) => {
      const among = listOf(operand);
      return (value) => !among.has(value);
    },
  ],
  ["contains", fragment((value, text) => value.includes(text))],
  ["startsWith", fragment((value, text) => value.startsWith(text))],
  ["endsWith", fragment((value, text) => value.endsWith(text))],
  // This converter's `like` distinguishes case. That is its choice as an engine.
  ["like", pattern(false)],
  ["ilike", pattern(true)],
]);

/** The two operators that are asked of a field that holds null as well. */
export const nullTests: ReadonlyMap<string, (held: Held) => boolean> = new Map([
  ["isNull", (held: Held): boolean => held === null],
  ["isNotNull", (held: Held): boolean => held !== null],
]);
