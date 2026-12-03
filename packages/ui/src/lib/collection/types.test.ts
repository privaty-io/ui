import { describe, expect, expectTypeOf, it } from "vitest";
import { normalizeOptions, toOptions } from "./options.js";
import type { OptionGroup, OptionItem, OptionOf, OptionValueOf } from "./types.js";

// What a chooser's value and callbacks are typed as, from the type of an entry of `options`.

interface Plan extends OptionItem<1 | 2> {
  seats: number;
}

describe("the value type of options", () => {
  it("is the entry itself for bare values", () => {
    expectTypeOf<OptionValueOf<string>>().toEqualTypeOf<string>();
    expectTypeOf<OptionValueOf<number>>().toEqualTypeOf<number>();
    expectTypeOf<OptionValueOf<"s" | "m">>().toEqualTypeOf<"s" | "m">();
    expect(normalizeOptions(["s", "m"], "Test").items.map((item) => item.key)).toEqual(["s", "m"]);
  });

  it("is the `value` of an option, through a group too", () => {
    expectTypeOf<OptionValueOf<Plan>>().toEqualTypeOf<1 | 2>();
    expectTypeOf<OptionValueOf<OptionGroup<Plan>>>().toEqualTypeOf<1 | 2>();
    expectTypeOf<OptionValueOf<"none" | Plan | OptionGroup<Plan | "all">>>().toEqualTypeOf<
      "none" | "all" | 1 | 2
    >();
    const plans: Plan[] = [{ value: 1, label: "Free", seats: 1 }];
    expect(normalizeOptions(plans, "Test").items[0]?.option.seats).toBe(1);
  });
});

describe("the option type of options", () => {
  it("is the option as it was given, and one made of a bare value", () => {
    expectTypeOf<OptionOf<Plan>>().toEqualTypeOf<Plan>();
    expectTypeOf<OptionOf<OptionGroup<Plan>>>().toEqualTypeOf<Plan>();
    // Not `toEqualTypeOf`: the type keeps the mark that stops it from being inferred from.
    expectTypeOf<OptionOf<"s" | "m">>().toExtend<OptionItem<"s"> | OptionItem<"m">>();
    expectTypeOf<OptionItem<"s"> | OptionItem<"m">>().toExtend<OptionOf<"s" | "m">>();
    expect(normalizeOptions(["s"], "Test").items[0]?.option).toEqual({ value: "s", label: "s" });
  });

  it("keeps what `toOptions` made of a list of records", () => {
    const users = [{ id: 7, name: "Ada", team: "Core" }];
    const made = toOptions(users, { value: "id", label: "name", group: "team" });
    type Entry = (typeof made)[number];
    expectTypeOf<OptionValueOf<Entry>>().toEqualTypeOf<number>();
    expectTypeOf<OptionOf<Entry>["item"]>().toEqualTypeOf<{
      id: number;
      name: string;
      team: string;
    }>();
    expect(normalizeOptions(made, "Test").items[0]?.option.item).toBe(users[0]);
  });
});
