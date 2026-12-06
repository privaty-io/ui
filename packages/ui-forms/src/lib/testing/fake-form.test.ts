import { describe, expect, expectTypeOf, it } from "vitest";
import type { FormController } from "../controller/controller.js";
import { coreOf } from "../controller/internals.js";
import { fakeForm } from "./fake-form.js";
import type { Booking } from "./fake.fixture.js";

// What a fake says of itself, where no page is needed. The rest is in the browser tests.

describe("fakeForm", () => {
  it("is a controller of the values and the result it was typed with", () => {
    const { form } = fakeForm<Booking, string>({ initialValues: { name: "Ada" } });
    expectTypeOf(form).toEqualTypeOf<FormController<Booking, string>>();
    expectTypeOf<Parameters<typeof form.number>[0]>().toEqualTypeOf<
      "id" | "seats" | `rooms.${number}`
    >();
    expect([form.values.name, form.dirty, form.valid]).toEqual(["Ada", false, true]);
  });

  it("has an id a server and a browser agree on, or the one it was given", () => {
    expect([fakeForm().form.id, fakeForm().form.id]).toEqual(["fake-form", "fake-form"]);
    expect(fakeForm({ id: "booking" }).form.id).toBe("booking");
  });

  it.for([
    ["function", [false, false, false]],
    ["sveltekit", [true, true, true]],
  ] as const)("behaves like the %s backend", ([like, flags]) => {
    const { form } = fakeForm<Booking>({ like });
    const { backend } = coreOf(form);
    expect([backend.serverValidation, backend.submitsNatively, form.ready]).toEqual(flags);
    expect([backend.clientValidation, backend.keepsServerIssues]).toEqual([true, true]);
    expect(typeof backend.readInput).toBe(like === "sveltekit" ? "function" : "undefined");
  });

  it("names a field by its path, a place in a list included", () => {
    const { form } = fakeForm<Booking>({ like: "sveltekit" });
    expect(form.field("guests.1.name").name).toBe("guests.1.name");
    expect(form.list("rooms", { of: "number" }).name).toBe("rooms");
  });

  it("has no rules in the browser where it is told so, and asks the server it is like", async () => {
    const found = [{ path: "name", message: "Taken" }];
    const alone = fakeForm<Booking>({ clientValidation: false, onvalidate: () => found });
    await expect(alone.form.validate()).resolves.toBe(true);
    expect([coreOf(alone.form).backend.clientValidation, alone.form.valid]).toEqual([false, true]);
    const served = fakeForm<Booking>({
      like: "sveltekit",
      clientValidation: false,
      onvalidate: () => found,
    });
    await expect(served.form.validate()).resolves.toBe(false);
    expect([served.validations, served.form.valid]).toEqual([["full"], false]);
  });
});
