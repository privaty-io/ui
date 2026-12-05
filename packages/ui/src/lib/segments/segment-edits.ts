import type { SegmentKind } from "../formatting/segments.js";
import type { SegmentAdapter, SegmentItem, SegmentParts } from "./types.js";
import { padded, stepTo, typeDigit, wrap } from "./typing.js";

// What a segment shows and says, and what it holds after an edit. The entry keeps the state;
// these work it out.

/** The segment that is being typed into, and its digits so far. */
export interface Typing {
  kind: SegmentKind;
  digits: string;
}

type Held = number | null | undefined;

/** The text of a segment: what is being typed, its number, or its placeholder. */
export function shown(
  adapter: SegmentAdapter,
  kind: SegmentKind,
  value: Held,
  typing: Typing | null,
): string {
  const digits = adapter.typed(kind).digits;
  if (typing?.kind === kind) return padded(typing.digits, digits);
  if (typeof value !== "number") return adapter.placeholder(kind);
  return adapter.shown?.(kind, value) ?? padded(value, digits);
}

/** A segment as it is drawn, but for its tab stop, which the entry knows. */
export function described(
  adapter: SegmentAdapter,
  kind: SegmentKind,
  parts: SegmentParts,
  typing: Typing | null,
): Omit<Extract<SegmentItem, { kind: SegmentKind }>, "tabindex"> {
  const value = parts[kind];
  const empty = typeof value !== "number" && typing?.kind !== kind;
  // A segment always says its value in words of its own. VoiceOver makes a percentage of a
  // spinbutton that has a number and a range and nothing else: an hour of 7 is "54.5%".
  const plain = typeof value === "number" ? String(value) : typing?.digits;
  return {
    kind,
    text: shown(adapter, kind, value, typing),
    empty,
    label: adapter.label(kind),
    ...adapter.range(kind, parts),
    now: typeof value === "number" ? value : undefined,
    spoken: empty ? adapter.empty() : (adapter.spoken?.(kind, parts) ?? plain),
    numeric: adapter.typed(kind).digits > 0,
  };
}

/**
 * A segment with its last digit taken off: the number left, and the digits that go on being
 * typed. Undefined for a segment that was empty already.
 */
export function erased(
  adapter: SegmentAdapter,
  kind: SegmentKind,
  value: Held,
  typing: Typing | null,
): { value: number | null; typing: Typing | null } | undefined {
  const limits = adapter.typed(kind);
  const digits = typing?.kind === kind ? typing.digits : String(value ?? "");
  if (digits === "") return undefined;
  const left = digits.slice(0, -1);
  if (left === "" || limits.digits === 0) return { value: null, typing: null };
  return {
    value: Number(left) < limits.min ? null : Number(left),
    typing: { kind, digits: left },
  };
}

/** A segment after an arrow or a page key. An empty one starts where the adapter says. */
export function stepped(
  adapter: SegmentAdapter,
  kind: SegmentKind,
  parts: SegmentParts,
  size: "step" | "page",
  direction: 1 | -1,
): number {
  const { min, max } = adapter.range(kind, parts);
  const within = (value: number): number => Math.min(Math.max(value, min), max);
  const now = parts[kind];
  if (typeof now !== "number") return within(adapter.start(kind));
  return size === "page"
    ? wrap(within(now), direction * adapter.page(kind), min, max)
    : stepTo(within(now), direction, adapter.step(kind), min, max);
}

/** What a typed number is once its segment is left: nothing, where it is below what counts. */
export function settled(adapter: SegmentAdapter, kind: SegmentKind, value: number): number | null {
  const number = adapter.settle?.(kind, value) ?? value;
  return number < adapter.typed(kind).min ? null : number;
}

/**
 * A segment after a digit was typed into it. While more digits may follow it goes on being
 * typed. Undefined for a segment that takes no digits.
 */
export function typedInto(
  adapter: SegmentAdapter,
  kind: SegmentKind,
  typing: Typing | null,
  digit: string,
): { value: number | null; typing: Typing | null } | undefined {
  const limits = adapter.typed(kind);
  if (limits.digits === 0) return undefined;
  const typed = typeDigit(limits, typing?.kind === kind ? typing.digits : "", digit);
  if (typed.done) return { value: settled(adapter, kind, typed.value), typing: null };
  return {
    value: typed.value < limits.min ? null : typed.value,
    typing: { kind, digits: typed.digits },
  };
}

/** A value as the field would write it: for a list of values to choose from. */
export function writtenOut(adapter: SegmentAdapter, value: string): string {
  const parts = adapter.read(value);
  return adapter
    .layout()
    .map((part) =>
      part.kind === "literal" ? part.text : shown(adapter, part.kind, parts[part.kind], null),
    )
    .join("");
}
