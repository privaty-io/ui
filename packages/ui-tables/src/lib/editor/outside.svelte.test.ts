import "../testing/tailwind.fixture.css";
import { tick } from "svelte";
import { afterEach, describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { cleanup } from "vitest-browser-svelte";
import { TableController } from "../controller/controller.svelte.js";
import { focused, pointerAway, silence } from "../testing/page.fixture.js";
import { action, edit, editorPlace, input, isOpen } from "./editor-page.fixture.js";
import { editingOf, items, type Changed, type Created, type Updated } from "./editor.fixture.js";

// An editor that is opened and closed from outside the table: by `editing`, by the
// controller, and by rows that leave.

const create: Created = silence;
const update: Updated = silence;
const both = { oncreate: create, onupdate: update };

afterEach(async () => {
  cleanup();
  await pointerAway();
});

describe("`editing`, set by the page", () => {
  it("opens the editor it names as the table is created, and takes no focus for it", async () => {
    const changed = vi.fn<Changed>();
    await edit({ ...both, editing: { mode: "edit", key: 3 }, oneditingchange: changed });
    expect([editorPlace(), input("name").value, focused()]).toEqual([2, "Chisel", "body"]);
    expect(changed).not.toHaveBeenCalled();
  });

  it("opens, moves and closes the editor as it changes, without a word to the page", async () => {
    const changed = vi.fn<Changed>();
    const page = await edit({ ...both, oneditingchange: changed });
    await page.rerender({ editing: { mode: "create" } });
    expect(editorPlace()).toBe(0);
    await expect.poll(() => document.activeElement).toBe(input("name"));
    await page.rerender({ editing: { mode: "edit", key: 2 } });
    expect([editorPlace(), input("name").value]).toEqual([1, "Bellows"]);
    await page.rerender({ editing: null });
    expect([isOpen(), changed.mock.calls]).toEqual([false, []]);
  });

  it.for([
    ["a row that is not there", { mode: "edit", key: 9 }, both],
    ["a new row where none can be created", { mode: "create" }, { onupdate: update }],
    ["a row where none can be edited", { mode: "edit", key: 1 }, { oncreate: create }],
    ["a row where editing is switched off", { mode: "edit", key: 1 }, { ...both, editable: false }],
  ] as const)("is set back where it names %s", async ([, editing, given]) => {
    const changed = vi.fn<Changed>();
    await edit({ ...given, editing, oneditingchange: changed });
    await expect.poll(() => editingOf()).toBeNull();
    expect([isOpen(), changed.mock.calls]).toEqual([false, [[null, { reason: "unavailable" }]]]);
  });

  it("keeps what was typed when it names the open editor again", async () => {
    const page = await edit({ ...both, editing: { mode: "edit", key: 1 } });
    await userEvent.fill(input("name"), "Hammer");
    await page.rerender({ editing: { mode: "edit", key: 1 } });
    expect(input("name").value).toBe("Hammer");
  });
});

describe("a row that leaves while it is edited", () => {
  it("closes its editor, tells the page, and hands the focus on", async () => {
    const changed = vi.fn<Changed>();
    const page = await edit({ ...both, oneditingchange: changed });
    await userEvent.click(action("edit", 1));
    await expect.poll(() => document.activeElement).toBe(input("name"));
    await page.rerender({ rows: items.filter((item) => item.id !== 2) });
    await expect.poll(() => editingOf()).toBeNull();
    expect([isOpen(), changed.mock.lastCall]).toEqual([false, [null, { reason: "unavailable" }]]);
    await expect.poll(focused).toBe("table.scroll");
  });

  it("waits for rows that are on their way before it gives the row up", async () => {
    const page = await edit({ ...both, editing: { mode: "edit", key: 2 }, loading: true });
    await page.rerender({ rows: [] });
    // Drawn where it last stood, for as long as the rows may still hold it.
    expect([editorPlace(), input("name").value]).toEqual([0, "Bellows"]);
    await page.rerender({ rows: items, loading: false });
    expect([editorPlace(), editingOf()]).toEqual([1, { mode: "edit", key: 2 }]);
    await page.rerender({ rows: [], loading: false });
    await expect.poll(() => editingOf()).toBeNull();
  });
});

describe("a table's controller", () => {
  it("opens and closes the editor, and has its form", async () => {
    const controller = new TableController();
    const changed = vi.fn<Changed>();
    await edit({ ...both, controller, held: "none", oneditingchange: changed });
    expect(controller.form).toBeNull();
    controller.startEdit(2);
    await expect.poll(isOpen).toBe(true);
    expect([editorPlace(), controller.form?.value("name")]).toEqual([1, "Bellows"]);
    controller.startCreate();
    await expect.poll(editorPlace).toBe(0);
    controller.closeEditor();
    await expect.poll(isOpen).toBe(false);
    // What the page does itself it is not told of.
    expect([controller.form, changed.mock.calls]).toEqual([null, []]);
  });

  it("is what the table writes to, where the page gives it no `editing`", async () => {
    const controller = new TableController();
    const changed = vi.fn<Changed>();
    await edit({ ...both, controller, held: "none", oneditingchange: changed });
    await userEvent.click(action("add"));
    expect(controller.editing).toEqual({ mode: "create" });
    await userEvent.click(action("cancel"));
    expect([controller.editing, changed.mock.calls.length]).toEqual([null, 2]);
    controller.startEdit(9);
    await expect.poll(() => controller.editing).toBeNull();
  });

  it("gives way to an `editing` of the page's", async () => {
    const controller = new TableController();
    controller.startCreate();
    await edit({ ...both, controller, editing: { mode: "edit", key: 3 } });
    expect([editorPlace(), controller.editing]).toEqual([2, { mode: "create" }]);
    await userEvent.click(action("cancel"));
    expect([isOpen(), editingOf(), controller.editing]).toEqual([false, null, { mode: "create" }]);
  });
});

describe("a controller that outlives its table", () => {
  it("is asked before a table is there, keeps a draft when asked again, and has the next table open it", async () => {
    const controller = new TableController();
    controller.startEdit(2);
    await edit({ ...both, controller, held: "none" });
    expect([editorPlace(), input("name").value]).toEqual([1, "Bellows"]);
    await userEvent.fill(input("name"), "Hammer");
    controller.startEdit(2);
    await tick();
    expect(input("name").value).toBe("Hammer");
    cleanup();
    expect(controller.editing).toEqual({ mode: "edit", key: 2 });
    await edit({ ...both, controller, held: "none" });
    expect([editorPlace(), input("name").value]).toEqual([1, "Bellows"]);
  });
});
