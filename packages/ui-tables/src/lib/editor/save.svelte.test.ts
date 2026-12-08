import "../testing/tailwind.fixture.css";
import { afterEach, describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { cleanup } from "vitest-browser-svelte";
import { part, pointerAway, silence } from "../testing/page.fixture.js";
import {
  action,
  edit,
  editorCell,
  editorPlace,
  input,
  isOpen,
  ready,
} from "./editor-page.fixture.js";
import {
  editingOf,
  every,
  items,
  later,
  type Changed,
  type Created,
  type Updated,
} from "./editor.fixture.js";

// Saving through the page's own functions: what they are handed, and what the editor does
// while they are at it and once they have answered.

const update: Updated = silence;

afterEach(async () => {
  cleanup();
  await pointerAway();
});

async function saveable(): Promise<void> {
  await expect.poll(() => action("save").disabled).toBe(false);
}

describe("the save action of a new row", () => {
  it("hands `oncreate` what every kind of control holds, by the paths of the columns", async () => {
    const created = vi.fn<Created>();
    const warned = vi.spyOn(console, "warn").mockImplementation(silence);
    await edit({ columns: every, oncreate: created, editing: { mode: "create" } });
    await ready();
    await userEvent.fill(input("name"), "Drill");
    await userEvent.fill(input("price"), "9");
    await userEvent.click(input("active"));
    await userEvent.click(editorCell("tags").querySelectorAll("input").item(1));
    await userEvent.fill(input("jan"), "4");
    await saveable();
    await userEvent.click(action("save"));
    await expect.poll(() => created.mock.calls.length).toBe(1);
    const [values] = created.mock.lastCall ?? [];
    expect({ ...values, tags: [values?.tags].flat().map(String).toSorted() }).toEqual({
      name: "Drill",
      price: 9,
      active: true,
      tags: ["new", "sharp"],
      from: "2027-05-01",
      to: "2027-05-31",
      months: [
        { key: "jan", value: 4 },
        { key: "feb", value: 0 },
      ],
    });
    // No control was wired twice on the way: what `wire` gives is made once.
    expect(warned).not.toHaveBeenCalled();
    warned.mockRestore();
  });
});

describe("a new row that is being saved", () => {
  it("has a save action named as Add, closes once the page has answered, and says why", async () => {
    const answer = later();
    const changed = vi.fn<Changed>();
    await edit({ oncreate: () => answer.promise, oneditingchange: changed });
    await userEvent.click(action("add"));
    await ready();
    expect(action("save").getAttribute("aria-label")).toBe("Add row");
    await userEvent.fill(input("name"), "Drill");
    await saveable();
    await userEvent.click(action("save"));
    await expect.poll(() => "loading" in action("save").dataset).toBe(true);
    // Nothing ends an editor that is being saved, and none other opens.
    expect([
      action("reset").disabled,
      action("cancel").disabled,
      action("add").disabled,
      input("name").readOnly,
      editorPlace(),
    ]).toEqual([true, true, true, true, 0]);
    answer.resolve();
    await expect.poll(isOpen).toBe(false);
    expect([editingOf(), changed.mock.lastCall]).toEqual([null, [null, { reason: "success" }]]);
    await expect.poll(() => document.activeElement).toBe(action("add"));
  });
});

describe("the save action of a row", () => {
  it("is named Save, and hands `onupdate` the values, the row and its key", async () => {
    const updated = vi.fn<Updated>();
    await edit({ onupdate: updated });
    await userEvent.click(action("edit", 1));
    await ready();
    expect([action("save").getAttribute("aria-label"), action("save").disabled]).toEqual([
      "Save",
      true,
    ]);
    await userEvent.fill(input("price"), "15");
    await saveable();
    await userEvent.click(action("save"));
    await expect.poll(() => updated.mock.calls.length).toBe(1);
    expect(updated.mock.lastCall).toEqual([
      { name: "Bellows", price: 15, active: false },
      { row: items.at(1), key: 2 },
    ]);
    await expect.poll(() => document.activeElement).toBe(action("edit", 1));
  });

  it("is pressed by `Enter` in a control of another cell, which is left before it goes", async () => {
    const updated = vi.fn<Updated>();
    const warned = vi.spyOn(console, "warn").mockImplementation(silence);
    await edit({ onupdate: updated, editing: { mode: "edit", key: 1 } });
    await ready();
    await userEvent.fill(input("name"), "Hammer");
    await saveable();
    await userEvent.keyboard("{Enter}");
    await expect.poll(() => updated.mock.calls.length).toBe(1);
    expect(updated.mock.lastCall?.at(0)).toMatchObject({ name: "Hammer" });
    // The focus was in a control as the editor closed. Svelte warns of a handler that reads
    // what its snippet was given once that is gone.
    await expect.poll(isOpen).toBe(false);
    await expect.poll(() => document.activeElement).toBe(action("edit", 0));
    expect(warned.mock.calls).toEqual([]);
    warned.mockRestore();
  });

  it("can be pressed at once where the table says so", async () => {
    await edit({ onupdate: update, editing: { mode: "edit", key: 1 }, saveEnabledWhen: "always" });
    await ready();
    expect([action("save").disabled, action("reset").disabled]).toEqual([false, true]);
  });
});

describe("the reset action", () => {
  it("sets the controls back to what the editor started with", async () => {
    await edit({ onupdate: update, editing: { mode: "edit", key: 1 } });
    await ready();
    expect(action("reset").disabled).toBe(true);
    await userEvent.fill(input("name"), "Hammer");
    await userEvent.click(input("active"));
    await userEvent.click(action("reset"));
    // The browser sets an input back by itself, and the form hears of it a moment later.
    await expect
      .poll(() => [
        input("name").value,
        input("active").checked,
        action("reset").disabled,
        action("save").disabled,
      ])
      .toEqual(["Anvil", true, true, true]);
    expect(part("table.row").dataset.editing).toBe("");
  });
});
