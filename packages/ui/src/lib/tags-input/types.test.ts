import { describe, expect, expectTypeOf, it } from "vitest";
import type { TagsInputChangeDetail, TagsInputProps, TagsInputRejectReason } from "./types.js";

type Change = NonNullable<TagsInputProps["onvaluechange"]>;
type Reject = NonNullable<TagsInputProps["onreject"]>;

describe("the types of a tags input", () => {
  it("holds a list of strings, and is an input to whoever holds its element", () => {
    expectTypeOf<TagsInputProps["value"]>().toEqualTypeOf<string[] | undefined>();
    expectTypeOf<TagsInputProps["defaultValue"]>().toEqualTypeOf<string[] | undefined>();
    expectTypeOf<TagsInputProps["ref"]>().toEqualTypeOf<HTMLInputElement | null | undefined>();
    expectTypeOf<TagsInputProps>().toHaveProperty("inputmode");
    expectTypeOf<TagsInputProps>().not.toHaveProperty("maxlength");
    expect(true).toBe(true);
  });

  it("says what changed and why a value was refused", () => {
    expectTypeOf<Parameters<Change>>().toEqualTypeOf<[string[], TagsInputChangeDetail]>();
    expectTypeOf<Parameters<Reject>[1]["reason"]>().toEqualTypeOf<TagsInputRejectReason>();
    expectTypeOf<TagsInputChangeDetail["action"]>().toEqualTypeOf<"add" | "remove" | "clear">();
    expect(true).toBe(true);
  });
});
