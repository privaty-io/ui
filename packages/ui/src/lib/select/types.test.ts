import { describe, expect, expectTypeOf, it } from "vitest";
import type { OptionGroup, OptionItem } from "../collection/types.js";
import type { SelectChangeDetail, SelectProps } from "./types.js";

// What a select's value, callbacks and snippets are typed as, from the entry of `options`.

interface Plan extends OptionItem<1 | 2> {
  seats: number;
}

type Change<E> = NonNullable<SelectProps<E>["onvaluechange"]>;

describe("the types of a select", () => {
  it("takes its value from bare values, and allows nothing chosen", () => {
    expectTypeOf<SelectProps<"s" | "m">["value"]>().toEqualTypeOf<"s" | "m" | null | undefined>();
    expectTypeOf<SelectProps<string>["defaultValue"]>().toEqualTypeOf<string | null | undefined>();
    expectTypeOf<SelectProps<number>["value"]>().toEqualTypeOf<number | null | undefined>();
    expect(true).toBe(true);
  });

  it("takes its value from the options, through groups too", () => {
    type Entry = "none" | Plan | OptionGroup<Plan>;
    expectTypeOf<SelectProps<Entry>["value"]>().toEqualTypeOf<"none" | 1 | 2 | null | undefined>();
    expect(true).toBe(true);
  });

  it("hands the callbacks the value and the option as it was given", () => {
    expectTypeOf<Parameters<Change<Plan>>[0]>().toEqualTypeOf<1 | 2 | null>();
    expectTypeOf<Parameters<Change<Plan>>[1]>().toEqualTypeOf<SelectChangeDetail<Plan>>();
    expectTypeOf<SelectChangeDetail<Plan>["option"]>().toEqualTypeOf<Plan | null>();
    expect(true).toBe(true);
  });

  it("hands the filter and the snippets the option as it was given", () => {
    type Filter = Exclude<SelectProps<Plan>["filter"], false | undefined>;
    expectTypeOf<Parameters<Filter>[0]>().toEqualTypeOf<Plan>();
    expectTypeOf<Parameters<Filter>[1]>().toEqualTypeOf<string>();
    // Not `toEqualTypeOf`: the types keep the mark that stops them from being inferred from.
    type Row = Parameters<NonNullable<SelectProps<Plan>["option"]>>[0]["option"];
    expectTypeOf<Row>().toExtend<Plan>();
    expectTypeOf<Plan>().toExtend<Row>();
    type Shown = Parameters<NonNullable<SelectProps<Plan>["selection"]>>[0]["option"];
    expectTypeOf<Shown>().toExtend<Plan>();
    expectTypeOf<Plan>().toExtend<Shown>();
    expect(true).toBe(true);
  });

  it("is a field: it takes the field's props and an element's attributes", () => {
    type Props = SelectProps<string>;
    expectTypeOf<Props>().toHaveProperty("label");
    expectTypeOf<Props>().toHaveProperty("labelPlacement");
    expectTypeOf<Props>().toHaveProperty("aria-describedby");
    expectTypeOf<Props>().not.toHaveProperty("type");
    expectTypeOf<Props["ref"]>().toEqualTypeOf<HTMLElement | null | undefined>();
    expectTypeOf<Props>().toHaveProperty("form");
    expect(true).toBe(true);
  });
});
