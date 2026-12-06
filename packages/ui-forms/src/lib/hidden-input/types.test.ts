import type { PartialUiConfig, UiDefaults, UiLabels } from "@privaty/ui";
import { describe, expect, expectTypeOf, it } from "vitest";
import type { FormProps } from "../form/types.js";
import type { SubmitButtonEnabledWhen } from "../submit-button/types.js";
import type { HiddenInputProps } from "./types.js";

interface Row {
  id: number;
  slug: string;
  done: boolean;
  owner: { id: string; tags: string[] };
}

describe("the types of the pieces", () => {
  it("take for a hidden value a path of the form that holds a text or a number", () => {
    type Name = HiddenInputProps<Row>["name"];
    expectTypeOf<"id" | "slug" | "owner.id">().toExtend<Name>();
    expectTypeOf<"done">().not.toExtend<Name>();
    expectTypeOf<"owner">().not.toExtend<Name>();
    expectTypeOf<"nothing">().not.toExtend<Name>();
    // A form whose values are not known takes any path.
    expectTypeOf<HiddenInputProps["name"]>().toEqualTypeOf<string>();
    const carried: HiddenInputProps<Row> = { name: "owner.id", value: 7 };
    expect(carried.name).toBe("owner.id");
  });

  it("hand `onsuccess` the result as the form's own type has it", () => {
    type Heard = Parameters<NonNullable<FormProps<Row, { id: number }>["onsuccess"]>>[0];
    expectTypeOf<Heard>().toEqualTypeOf<{ id: number }>();
    const saved: Heard = { id: 7 };
    expect(saved.id).toBe(7);
  });

  it("type the package's labels, default props and recipes in the config of core", () => {
    expectTypeOf<NonNullable<UiLabels["submitButton"]>["label"]>().toEqualTypeOf<string>();
    expectTypeOf<NonNullable<UiLabels["formError"]>["general"]>().toEqualTypeOf<string>();
    type Gate = NonNullable<NonNullable<UiDefaults["SubmitButton"]>["enabledWhen"]>;
    expectTypeOf<Gate>().toEqualTypeOf<SubmitButtonEnabledWhen>();
    const config = {
      labels: { resetButton: { label: "Start over" } },
      defaults: { Form: { marker: "auto" }, SubmitButton: { enabledWhen: "valid" } },
      recipes: { form: { base: "gap-8" }, formError: { parts: { list: "list-decimal" } } },
    } satisfies PartialUiConfig;
    expect(Object.keys(config)).toEqual(["labels", "defaults", "recipes"]);
  });
});
