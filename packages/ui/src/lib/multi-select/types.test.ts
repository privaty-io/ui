import { describe, expect, expectTypeOf, it } from "vitest";
import type { OptionGroup, OptionItem } from "../collection/types.js";
import type { MultiSelectChangeDetail, MultiSelectProps } from "./types.js";

// What a multi-select's value, callbacks and snippets are typed as, from the entry of `options`.

interface Plan extends OptionItem<1 | 2> {
  seats: number;
}

type Change<E> = NonNullable<MultiSelectProps<E>["onvaluechange"]>;
type TagArgs<E> = Parameters<NonNullable<MultiSelectProps<E>["tag"]>>[0];

describe("the types of a multi-select", () => {
  it("takes a list of values, from bare values and from options in groups", () => {
    expectTypeOf<MultiSelectProps<"s" | "m">["value"]>().toEqualTypeOf<("s" | "m")[] | undefined>();
    expectTypeOf<MultiSelectProps<string>["value"]>().toEqualTypeOf<string[] | undefined>();
    type Entry = "none" | Plan | OptionGroup<Plan>;
    expectTypeOf<MultiSelectProps<Entry>["value"]>().toEqualTypeOf<
      ("none" | 1 | 2)[] | undefined
    >();
    expect(true).toBe(true);
  });

  it("takes a default that it only reads", () => {
    expectTypeOf<MultiSelectProps<number>["defaultValue"]>().toEqualTypeOf<
      readonly number[] | undefined
    >();
    expect(true).toBe(true);
  });

  it("hands the callbacks the list, the option as it was given, and what was done", () => {
    expectTypeOf<Parameters<Change<Plan>>[0]>().toEqualTypeOf<(1 | 2)[]>();
    expectTypeOf<Parameters<Change<Plan>>[1]>().toEqualTypeOf<MultiSelectChangeDetail<Plan>>();
    expectTypeOf<MultiSelectChangeDetail<Plan>["option"]>().toEqualTypeOf<Plan | null>();
    expectTypeOf<MultiSelectChangeDetail<Plan>["action"]>().toEqualTypeOf<
      "select" | "deselect" | "clear"
    >();
    expect(true).toBe(true);
  });

  it("hands the tag snippet the option as it was given", () => {
    expectTypeOf<TagArgs<Plan>>().toExtend<{ option: Plan }>();
    expectTypeOf<{ option: Plan }>().toExtend<TagArgs<Plan>>();
    expect(true).toBe(true);
  });
});
