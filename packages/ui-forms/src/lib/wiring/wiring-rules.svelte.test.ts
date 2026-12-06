import { DateRangePicker, TextInput } from "@privaty/ui";
import { afterEach, describe, expect, it } from "vitest";
import { cleanup } from "vitest-browser-svelte";
import { controls } from "./controls.fixture.js";
import { loose, stepped, typed } from "./gestures.fixture.js";
import { backends, made, type Wired } from "./sheet.fixture.js";
import { wiredPage } from "./wired.fixture.js";

afterEach(() => {
  cleanup();
});

const first = controls.at(0) as Wired;

describe.for(backends)("%s, when its controls are read-only", (backend) => {
  it("leaves a read-only Fieldset its say while the form is idle", async () => {
    const { form } = made(backend, first);
    const page = await wiredPage({ form, wired: first, locked: true });
    await expect.poll(() => form.ready).toBe(true);
    // The wiring says nothing while the form is idle, so whatever stands around the control does.
    expect([form.field("text").readonly, page.readonly()]).toEqual([undefined, true]);
    expect(page.control().querySelector("input")?.readOnly).toBe(true);
  });
});

const place: Wired = {
  id: "a place in a list",
  component: loose(TextInput),
  wire: (form) => form.field("lines.1.sku"),
  start: { lines: [{ sku: "A-1" }, { sku: "B-2" }] },
  next: {},
  third: {},
  edit: typed('[data-ui="text-input.input"]', "C-3"),
};

describe.for(backends)("%s, a path with a place in a list", (backend) => {
  it("is wired like any other field, and sent at its place", async () => {
    const { form, sent, release } = made(backend, place);
    const page = await wiredPage({ form, wired: place });
    const input = page.control().querySelector("input") as HTMLInputElement;
    expect(input.value).toBe("B-2");
    await place.edit(page.control());
    expect(form.values.lines).toEqual([{ sku: "A-1" }, { sku: "C-3" }]);
    await expect.poll(() => form.touched("lines.1.sku")).toBe(true);
    await page.press();
    await expect.poll(() => sent.map((values) => values.lines?.at(1))).toEqual([{ sku: "C-3" }]);
    release();
  });
});

const range = controls.find(({ id }) => id === "DateRangePicker") as Wired;
const both = [
  { path: "to", message: "to is too late" },
  { path: "from", message: "from is too early" },
];

describe.for(backends)("%s, a range", (backend) => {
  it("is one field: both gates open with one commit, the start's messages first", async () => {
    const { form } = made(backend, { ...range, component: loose(DateRangePicker) }, () => both);
    const page = await wiredPage({ form, wired: range });
    await expect.poll(() => form.valid).toBe(false);
    expect([page.error(), form.range("from", "to").error]).toEqual(["", []]);
    await stepped("year", 1)(page.control());
    await expect
      .poll(() => form.range("from", "to").error)
      .toEqual(["from is too early", "to is too late"]);
    expect([form.touched("from"), form.touched("to")]).toEqual([true, true]);
    // Each path still answers for itself.
    expect([form.errors("from"), form.errors("to")]).toEqual([
      ["from is too early"],
      ["to is too late"],
    ]);
    expect(page.error()).toContain("from is too early");
    expect(page.error()).toContain("to is too late");
  });
});

const group = controls.find(({ id }) => id === "CheckboxGroup") as Wired;

describe.for(backends)("%s, an issue inside the value of a list", (backend) => {
  it("shows at the control that holds the list", async () => {
    const { form } = made(backend, group, () => [{ path: "picked.0", message: "One is taken" }]);
    const page = await wiredPage({ form, wired: group });
    expect(page.error()).toBe("");
    await page.press();
    await expect.poll(() => page.error()).toBe("One is taken");
    expect(form.errors("picked")).toEqual(["One is taken"]);
  });
});
