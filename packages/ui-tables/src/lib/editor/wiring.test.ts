import { createForm, type FormController } from "@privaty/ui-forms";
import { describe, expect, expectTypeOf, it, vi } from "vitest";
import type { ColumnWiring, TableProps } from "../index.js";
import { wiringOf } from "./wiring.js";

// What `wire` hands the control of a column: the form's wiring for the column's field, with
// the column's label and whether it is required.

function nothing(): void {
  // A form that is never sent.
}

interface Setup {
  wire: ColumnWiring;
  form: FormController;
  column: { label: string; required: boolean };
  state: { hidden: boolean };
  misused: ReturnType<typeof vi.fn<(method: "range" | "other") => void>>;
}

function setup(endName?: string): Setup {
  const form: FormController = createForm<Record<string, unknown>>({
    initialValues: { name: "Anvil", price: 40, active: true, tags: [1, 2], from: "2027-01-01" },
    submit: nothing,
  });
  const column = { label: "Name", required: true };
  const state = { hidden: false };
  const misused = vi.fn<(method: "range" | "other") => void>();
  const wire = wiringOf({
    form,
    field: { name: endName === undefined ? "name" : "from", endName },
    column,
    hidden: () => state.hidden,
    misused,
  });
  return { wire, form, column, state, misused };
}

describe("the wiring of a column", () => {
  it("is the form's for the column's field, with the column's label and `required`", () => {
    const { wire, form } = setup();
    const props = wire.field();
    expect([props.name, props.value, props.label, props.required]).toEqual([
      "name",
      "Anvil",
      "Name",
      true,
    ]);
    expect(Object.keys(props)).toEqual([...Object.keys(form.field("name")), "label", "required"]);
    expect({ ...wire.props }).toEqual({ label: "Name", required: true });
  });

  it("is made once, and says what the column says now", () => {
    const { wire, column } = setup();
    const props = wire.field();
    column.label = "Title";
    column.required = false;
    expect([wire.field(), props.label, props.required, wire.props.label]).toEqual([
      props,
      "Title",
      false,
      "Title",
    ]);
    expect(wire.field()).toBe(props);
  });

  it("hides the label of a checkbox where the table's labels are hidden, and of nothing else", () => {
    const { wire, state } = setup();
    const checked = wire.checked();
    expect(["labelPlacement" in checked, checked.labelPlacement]).toEqual([true, undefined]);
    state.hidden = true;
    expect([checked.labelPlacement, "labelPlacement" in wire.field()]).toEqual(["hidden", false]);
  });

  it("says when a method does not fit the column", () => {
    const plain = setup();
    plain.wire.number();
    plain.wire.list();
    expect(plain.misused).not.toHaveBeenCalled();
    plain.wire.range();
    expect(plain.misused.mock.calls).toEqual([["range"]]);
    const range = setup("to");
    expect([range.wire.range().startName, range.wire.range().endName]).toEqual(["from", "to"]);
    expect(range.misused).not.toHaveBeenCalled();
    range.wire.field();
    expect(range.misused.mock.calls).toEqual([["other"]]);
  });
});

describe("the types of the wiring", () => {
  it("are those of the form's, so each fits the control it is for", () => {
    const { wire } = setup();
    expectTypeOf(wire.field().value).toEqualTypeOf<string | undefined>();
    expectTypeOf(wire.number().value).toEqualTypeOf<number | undefined>();
    expectTypeOf(wire.checked().checked).toEqualTypeOf<boolean>();
    expectTypeOf(wire.list().value).toEqualTypeOf<string[] | undefined>();
    expectTypeOf(wire.list({ of: "number" }).value).toEqualTypeOf<number[] | undefined>();
    expectTypeOf(wire.checked().labelPlacement).toEqualTypeOf<"hidden" | undefined>();
    expectTypeOf(wire.field()).toHaveProperty("label").toEqualTypeOf<string>();
    expect(wire.checked().name).toBe("name");
  });

  it("take a form of the page's own type for an editor, and rules over an object", () => {
    interface Product {
      name: string;
      price: number;
    }
    const typed = createForm<Product>({
      initialValues: { name: "", price: 0 },
      submit: nothing,
    });
    type Props = TableProps<Product>;
    expectTypeOf<() => typeof typed>().toExtend<NonNullable<Props["editorForm"]>>();
    expectTypeOf<Parameters<NonNullable<Props["onupdate"]>>[1]>().toEqualTypeOf<{
      row: Product;
      key: string | number;
    }>();
    expect(typed.values.name).toBe("");
  });
});
