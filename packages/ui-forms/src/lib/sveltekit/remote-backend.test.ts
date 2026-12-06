import { describe, expect, expectTypeOf, it } from "vitest";
import type { FormController } from "../controller/controller.js";
import { coreOf } from "../controller/internals.js";
import { remoteForm } from "../sveltekit.js";
import { idOfAction } from "./id.js";
import { fakeRemote } from "./remote.fixture.js";

// What a remote form's backend does where there is no document: on a server, and for what
// needs none. The rest is in the browser tests.

// A type, as a schema infers one: an interface is no input of a remote form to SvelteKit.
// eslint-disable-next-line @typescript-eslint/consistent-type-definitions
type Order = {
  customer: { name: string };
  amount: number;
  paid: boolean;
  tags: string[];
  seats: number[];
  lines: { sku: string }[];
};

function order() {
  const { remote, form } = fakeRemote<Order, string>(() => ({}), "h4sh/saveOrder");
  return { remote, form: remoteForm(form) };
}

describe("a remote form's backend", () => {
  it("says what it can do: a server to ask, a form the browser could send by itself", () => {
    const { backend } = coreOf(order().form);
    expect([backend.clientValidation, backend.serverValidation]).toEqual([false, true]);
    expect([backend.keepsServerIssues, backend.submitsNatively]).toEqual([true, true]);
    expect(backend.clientValid).toBe(true);
  });

  it.for([
    ["customer.name", "string", "customer.name/h4sh/saveOrder"],
    ["amount", "number", "n:amount/h4sh/saveOrder"],
    ["paid", "boolean", "b:paid/h4sh/saveOrder"],
    ["tags", "string-list", "tags[]/h4sh/saveOrder"],
    ["seats", "number-list", "n:seats[]/h4sh/saveOrder"],
    ["lines.1.sku", "string", "lines[1].sku/h4sh/saveOrder"],
  ] as const)("names %s as the framework reads a %s back", ([path, kind, name]) => {
    expect(coreOf(order().form).backend.fieldName(path, kind)).toBe(name);
  });

  it("hands the wiring those names", () => {
    const { form } = order();
    expect(form.field("customer.name").name).toBe("customer.name/h4sh/saveOrder");
    expect(form.checked("paid").name).toBe("b:paid/h4sh/saveOrder");
    expect(form.list("seats", { of: "number" }).name).toBe("n:seats[]/h4sh/saveOrder");
  });

  it("reads the framework's issues with dotted paths, the form's own without one", () => {
    const { remote, form } = order();
    remote.issues = [
      { name: "lines[1].sku", path: ["lines", 1, "sku"], message: "Unknown", server: true },
      { name: "", path: [], message: "Closed", server: true },
    ];
    expect(coreOf(form).backend.issues()).toEqual([
      { path: "lines.1.sku", message: "Unknown" },
      { path: null, message: "Closed" },
    ]);
    expect(coreOf(form).backend.issues()).toBe(coreOf(form).backend.issues());
  });
});

describe("a remote form's backend, where nothing can be asked", () => {
  it("lets go of no issue by itself: the server is asked again", () => {
    const { remote, form } = order();
    remote.issues = [{ name: "amount", path: ["amount"], message: "Too much", server: true }];
    coreOf(form).backend.dismissServerIssues("amount");
    expect(coreOf(form).backend.issues()).toEqual([{ path: "amount", message: "Too much" }]);
  });

  it("validates nothing on a server, and is ready there", async () => {
    const { remote, form } = order();
    await expect(form.validate()).resolves.toBe(true);
    form.setValue("amount", 4);
    expect([remote.requests, form.ready, form.values.amount]).toEqual([[], true, 4]);
  });
});

describe("the id of a remote form's element", () => {
  it("is the same from a server's spelling of the action and from a browser's", () => {
    const key = JSON.stringify("row 7/a");
    const server = `?page=2&/remote=h4sh/saveOrder/${encodeURIComponent(key)}`;
    const browser = `?page=2&/remote=${encodeURIComponent(`h4sh/saveOrder/${key}`)}`;
    expect(idOfAction(server)).toBe(idOfAction(browser));
    expect(idOfAction(server)).toMatch(/^ui-form-[a-z0-9]+$/u);
  });

  it("tells a form from another, and a keyed instance from its siblings", () => {
    const ids = ["h4sh/saveOrder", "h4sh/savePerson", 'h4sh/saveOrder/"7"', 'h4sh/saveOrder/"8"'];
    expect(new Set(ids.map((id) => idOfAction(`?/remote=${id}`))).size).toBe(4);
  });

  it("is the form's by default, and what was asked for otherwise", () => {
    const { form } = fakeRemote<Order, string>(() => ({}), "h4sh/saveOrder", "7");
    expect(remoteForm(form).id).toBe(idOfAction(form.action));
    expect(remoteForm(form, { id: "order" }).id).toBe("order");
  });
});

describe("the type of a remote form's controller", () => {
  it("has the form's input for its values and its output for its result", () => {
    const { form } = fakeRemote<Order, string>(() => ({}));
    expectTypeOf(remoteForm(form)).toEqualTypeOf<FormController<Order, string>>();
    expectTypeOf(remoteForm(form.for("7"))).toEqualTypeOf<FormController<Order, string>>();
    const made = remoteForm(form);
    expectTypeOf<Parameters<typeof made.field>[0]>().toEqualTypeOf<
      "customer.name" | `tags.${number}` | `lines.${number}.sku`
    >();
    const loose: FormController<Order> = remoteForm(form);
    expect(loose.values).toEqual({});
  });
});
