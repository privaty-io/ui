import { describe, expect, expectTypeOf, it } from "vitest";
import type { OptionGroup, OptionItem } from "../collection/types.js";
import type { ComboboxChangeDetail, ComboboxProps, ComboboxQueryReason } from "./types.js";

// What a combobox's value and callbacks are typed as, from the entry of `options`.

interface Customer extends OptionItem<number> {
  city: string;
}

type Change<E> = NonNullable<ComboboxProps<E>["onvaluechange"]>;
type Query = NonNullable<ComboboxProps["onquerychange"]>;

describe("the types of a combobox", () => {
  it("takes its value from the options, and its text as a string", () => {
    type Entry = "none" | Customer | OptionGroup<Customer>;
    expectTypeOf<ComboboxProps<Entry>["value"]>().toEqualTypeOf<
      "none" | number | null | undefined
    >();
    expectTypeOf<ComboboxProps<string>["defaultValue"]>().toEqualTypeOf<
      string | null | undefined
    >();
    expectTypeOf<ComboboxProps<Entry>["query"]>().toEqualTypeOf<string | undefined>();
    expect(true).toBe(true);
  });

  it("hands the callbacks the value, the option as it was given, and why the text changed", () => {
    expectTypeOf<Parameters<Change<Customer>>[0]>().toEqualTypeOf<number | null>();
    expectTypeOf<Parameters<Change<Customer>>[1]>().toEqualTypeOf<ComboboxChangeDetail<Customer>>();
    expectTypeOf<Parameters<Query>[1]["reason"]>().toEqualTypeOf<ComboboxQueryReason>();
    expect(true).toBe(true);
  });

  it("is an input to whoever holds its element, and has no value or list of the input's", () => {
    expectTypeOf<ComboboxProps["ref"]>().toEqualTypeOf<HTMLInputElement | null | undefined>();
    expectTypeOf<ComboboxProps>().not.toHaveProperty("list");
    expectTypeOf<ComboboxProps>().toHaveProperty("inputmode");
    expect(true).toBe(true);
  });
});
