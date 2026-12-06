import { describe, expect, it } from "vitest";
import { createForm } from "../create-form.js";
import type { FormController } from "./controller.js";

// What a control reports for nothing is its own: a text gives "", a chooser `null`, a box
// `false`, a list none. To the form they are one value, and so is what was never set.

interface Draft {
  name?: string | null;
  age?: number | null;
  agreed?: boolean;
  tags?: string[];
  from?: string | null;
  to?: string | null;
}

function nothing(): void {
  // Nothing is sent in a test of what is dirty.
}

function draft(initialValues: Draft): FormController {
  const form = createForm<Draft>({ initialValues, submit: nothing });
  form.field("name");
  form.number("age");
  form.checked("agreed");
  form.list("tags");
  form.range("from", "to");
  return form;
}

describe("dirty, for each kind of value", () => {
  it.for([
    ["name", "Ada", ""],
    ["name", "Ada", null],
    ["age", 3, null],
    ["agreed", true, false],
    ["tags", ["a"], []],
    ["from", "2026-05-10", null],
    ["to", "2026-05-12", ""],
  ] as const)(
    "comes with %s set to %o and goes when it is emptied again",
    ([path, value, none]) => {
      const form = draft({});
      form.setValue(path, value);
      expect(form.dirty).toBe(true);
      form.setValue(path, none);
      expect(form.dirty).toBe(false);
    },
  );

  it("leaves what a reset returns to, and the values it was made with, as they were", () => {
    const given: Draft = { name: "Ada", tags: ["a"] };
    const form = draft(given);
    form.setValue("name", "Grace");
    form.setValue("tags.0", "b");
    expect(given).toEqual({ name: "Ada", tags: ["a"] });
    form.reset();
    expect(form.values).toEqual({ name: "Ada", tags: ["a"] });
  });

  it("goes by the entries of a list, and by either end of a range", () => {
    const form = draft({ tags: ["a", "b"], from: "2026-05-10", to: "2026-05-12" });
    form.setValue("tags", ["a", "b"]);
    expect(form.dirty).toBe(false);
    form.setValue("tags", ["b", "a"]);
    expect(form.dirty).toBe(true);
    form.setValue("tags", ["a", "b"]);
    form.setValue("to", "2026-05-13");
    expect(form.dirty).toBe(true);
    form.setValue("to", "2026-05-12");
    expect(form.dirty).toBe(false);
  });
});
