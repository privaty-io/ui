import { defaultUiConfig } from "@privaty/ui";
import { describe, expect, expectTypeOf, it } from "vitest";
import { formSettings, type FormConfig } from "../config.js";
import { createForm } from "../create-form.js";
import type { FormController } from "./controller.js";
import type { FormPath, FormPathOf, FormValueAt } from "./path-types.js";

// What the type of a form's values says of its paths, and what the wiring hands a control.

interface Order {
  customer: { name: string; age: number | null };
  plan: "free" | "pro";
  paid: boolean;
  from: string | null;
  tags: string[];
  seats: number[];
  lines: { sku: string; amount: number }[];
}

const order: Order = {
  customer: { name: "", age: null },
  plan: "free",
  paid: false,
  from: null,
  tags: [],
  seats: [],
  lines: [],
};

function nothing(): void {
  // Nothing is sent in a test of types.
}

describe("the paths of a form", () => {
  it("are every way into its values, a place in a list as a number", () => {
    expectTypeOf<FormPath<Order>>().toEqualTypeOf<
      | "customer"
      | "customer.name"
      | "customer.age"
      | "plan"
      | "paid"
      | "from"
      | "tags"
      | `tags.${number}`
      | "seats"
      | `seats.${number}`
      | "lines"
      | `lines.${number}`
      | `lines.${number}.sku`
      | `lines.${number}.amount`
    >();
    expectTypeOf<FormPath<unknown>>().toEqualTypeOf<string>();
    expectTypeOf<FormValueAt<Order, "customer.age">>().toEqualTypeOf<number | null>();
    expectTypeOf<FormValueAt<Order, "lines.0.sku">>().toEqualTypeOf<string>();
    expect(createForm({ initialValues: order, submit: nothing }).value("plan")).toBe("free");
  });

  it("are told apart by what they hold, nothing aside", () => {
    expectTypeOf<FormPathOf<Order, string>>().toEqualTypeOf<
      "customer.name" | "plan" | "from" | `tags.${number}` | `lines.${number}.sku`
    >();
    expectTypeOf<FormPathOf<Order, number>>().toEqualTypeOf<
      "customer.age" | `seats.${number}` | `lines.${number}.amount`
    >();
    expectTypeOf<FormPathOf<Order, boolean>>().toEqualTypeOf<"paid">();
    expectTypeOf<FormPathOf<Order, readonly string[]>>().toEqualTypeOf<"tags">();
    expect(createForm({ initialValues: order, submit: nothing }).dirty).toBe(false);
  });
});

describe("the wiring of a form, in its types", () => {
  const form = createForm({ initialValues: order, submit: nothing });

  it("takes a path of the kind a method is for, and no other", () => {
    expectTypeOf<Parameters<typeof form.field>[0]>().toEqualTypeOf<FormPathOf<Order, string>>();
    expectTypeOf<Parameters<typeof form.number>[0]>().toEqualTypeOf<FormPathOf<Order, number>>();
    expectTypeOf<Parameters<typeof form.checked>[0]>().toEqualTypeOf<"paid">();
    // @ts-expect-error a path that is not there
    form.field("nmae");
    // @ts-expect-error a boolean is no text
    form.field("paid");
    // @ts-expect-error a list of numbers says so
    form.list("seats");
    // @ts-expect-error and a list of texts does not
    form.list("tags", { of: "number" });
    expect(form.list("seats", { of: "number" }).name).toBe("seats");
  });

  it("hands a control the value as the values hold it, and `undefined` for none", () => {
    expectTypeOf(form.field("customer.name").value).toEqualTypeOf<string | undefined>();
    expectTypeOf(form.field("plan").value).toEqualTypeOf<"free" | "pro" | undefined>();
    expectTypeOf(form.field("from").defaultValue).toEqualTypeOf<string | undefined>();
    expectTypeOf(form.number("customer.age").value).toEqualTypeOf<number | undefined>();
    expectTypeOf(form.list("tags").value).toEqualTypeOf<string[] | undefined>();
    expectTypeOf(form.checked("paid").checked).toEqualTypeOf<boolean>();
    expect(form.field("from").value).toBeUndefined();
  });

  it("is a controller of its values whatever its submit resolves to", () => {
    const saved = createForm({ initialValues: order, submit: () => Promise.resolve(7) });
    expectTypeOf(saved).toEqualTypeOf<FormController<Order, number>>();
    const loose: FormController<Order> = saved;
    const untyped: FormController = saved;
    expectTypeOf<Parameters<typeof untyped.field>[0]>().toEqualTypeOf<string>();
    expect(loose.id).toBe(saved.id);
  });

  it("takes any path where its values are a record under any name, as one that is not typed", () => {
    const record = createForm<Record<string, unknown>>({ initialValues: {}, submit: nothing });
    expectTypeOf<FormPath<Record<string, unknown>>>().toEqualTypeOf<string>();
    expectTypeOf(record.field("lines.0.sku").value).toEqualTypeOf<string | undefined>();
    expectTypeOf(record.number("lines.0.amount").value).toEqualTypeOf<number | undefined>();
    const untyped: FormController = record;
    expect(untyped.id).toBe(record.id);
  });
});

describe("the form settings of a config", () => {
  it("are a key of the shared config, with the message as it is and problem details by default", () => {
    const worded: FormConfig = { resolveMessage: (issue) => `! ${issue.message}` };
    const issue = { path: "name", message: "Taken" };
    const refused = { errors: [{ message: "Taken", location: "body.name" }] };
    const plain = formSettings(defaultUiConfig);
    const told = formSettings({ ...defaultUiConfig, form: worded });
    expect(told.resolveMessage(issue)).toBe("! Taken");
    expect([plain.resolveMessage(issue), plain.mapError(refused)]).toEqual(["Taken", [issue]]);
    const own = formSettings({ ...defaultUiConfig, form: { mapError: () => [] } });
    expect(own.mapError(refused)).toEqual([]);
  });
});
