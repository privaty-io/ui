import "../testing/tailwind.fixture.css";
import { afterEach, describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { cleanup } from "vitest-browser-svelte";
import { TableController } from "../controller/controller.svelte.js";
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
  items,
  later,
  rules,
  slowRules,
  type Changed,
  type Created,
  type EditorPage,
  type Updated,
} from "./editor.fixture.js";

// A save that is refused, in the browser or by the page, and what waits for a save to end.

const create: Created = silence;

afterEach(async () => {
  cleanup();
  await pointerAway();
});

type Page = Awaited<ReturnType<typeof edit>>;

/** Opens the editor of the first row, types a name and presses Save. */
async function saving(given: Partial<EditorPage>): Promise<Page> {
  const page = await edit({ editing: { mode: "edit", key: 1 }, ...given });
  await ready();
  await userEvent.fill(input("name"), "Hammer");
  await expect.poll(() => action("save").disabled).toBe(false);
  await userEvent.click(action("save"));
  return page;
}

/** The save is with the page: the rules have let it through, and it has no answer yet. */
async function sent(): Promise<void> {
  await expect.poll(() => "loading" in action("save").dataset).toBe(true);
}

const messages = (): Element | null => document.querySelector('[data-ui="table.message-row"]');
const message = (): string => part("table.message-row").textContent.trim();

describe("a save the page refuses", () => {
  it("leaves the editor open with what was typed, and says so under the row", async () => {
    const changed = vi.fn<Changed>();
    await saving({
      onupdate: () => Promise.reject(new Error("offline")),
      oneditingchange: changed,
    });
    await expect.poll(messages).toBeInstanceOf(HTMLElement);
    expect(message()).toBe("Something went wrong. Please try again.");
    expect([editorPlace(), input("name").value, editingOf(), changed.mock.calls]).toEqual([
      0,
      "Hammer",
      { mode: "edit", key: 1 },
      [],
    ]);
    // The message is a row of its own under the editor, as wide as the table.
    const row = part("table.message-row");
    expect([row.previousElementSibling, row.querySelector("td")?.colSpan]).toEqual([
      part("table.row"),
      5,
    ]);
    // What the page answered is no rule of the browser's: the row can be sent again.
    expect(action("save").disabled).toBe(false);
  });
});

// As an API answers: problem details, which the forms package reads off what was thrown.
const refusal = (): Error =>
  new Error("422", {
    cause: { status: 422, errors: [{ message: "Too short.", location: "body.name" }] },
  });

describe("what the page's answer says of a field", () => {
  it("stands under that field's control, with no rules in the browser at all", async () => {
    await saving({ onupdate: () => Promise.reject(refusal()) });
    await expect
      .poll(() => editorCell("name").querySelector('[data-ui="field.error"]')?.textContent.trim())
      .toBe("Too short.");
    // Nothing is left over for the row under the editor.
    expect([messages(), isOpen(), input("name").value]).toEqual([null, true, "Hammer"]);
    expect(action("save").disabled).toBe(false);
    await expect.poll(() => document.activeElement).toBe(input("name"));
  });
});

describe("the rules of an editor", () => {
  const strict = { editorSchema: rules, saveEnabledWhen: "always" } as const;

  it("say under a control what is wrong with it, and keep the save from the page", async () => {
    const created = vi.fn<Created>();
    await edit({ ...strict, oncreate: created, editing: { mode: "create" } });
    await ready();
    await userEvent.click(action("save"));
    await expect
      .poll(() => editorCell("name").querySelector('[data-ui="field.error"]')?.textContent.trim())
      .toBe("Give it a name.");
    expect([
      created.mock.calls.length,
      isOpen(),
      input("name").getAttribute("aria-invalid"),
    ]).toEqual([0, true, "true"]);
    // The press was on Save, and the focus goes to the first control with something to say.
    await expect.poll(() => document.activeElement).toBe(input("name"));
  });

  it("say under the row what belongs to no control", async () => {
    const created = vi.fn<Created>();
    await edit({ ...strict, oncreate: created, editing: { mode: "create" } });
    await ready();
    await userEvent.fill(input("name"), "Drill");
    await userEvent.fill(input("price"), "120");
    // What a form says of itself waits for an attempt to save.
    await userEvent.click(action("save"));
    await expect.poll(messages).toBeInstanceOf(HTMLElement);
    expect([message(), created.mock.calls.length]).toEqual(["Too dear for this list.", 0]);
    await userEvent.fill(input("price"), "80");
    await expect.poll(messages).toBeNull();
  });
});

describe("a change of `editing` while a save is on its way", () => {
  it("waits for the save, and is what happens once that has ended", async () => {
    const answer = later();
    const changed = vi.fn<Changed>();
    const page = await saving({ onupdate: () => answer.promise, oneditingchange: changed });
    await sent();
    await page.rerender({ editing: { mode: "edit", key: 3 } });
    expect([editorPlace(), input("name").value]).toEqual([0, "Hammer"]);
    answer.resolve();
    await expect.poll(editorPlace).toBe(2);
    // The page had moved on already: there is nothing to tell it.
    expect([input("name").value, editingOf(), changed.mock.calls]).toEqual([
      "Chisel",
      { mode: "edit", key: 3 },
      [],
    ]);
  });

  it("holds for a controller, and for a save that fails", async () => {
    const answer = later();
    const controller = new TableController();
    controller.startEdit(1);
    const given = { controller, held: "none", editing: undefined } as const;
    const page = await saving({ ...given, oncreate: create, onupdate: () => answer.promise });
    await sent();
    controller.closeEditor();
    controller.startCreate();
    await page.rerender({});
    expect([editorPlace(), "loading" in action("save").dataset]).toEqual([0, true]);
    answer.reject(new Error("offline"));
    await expect.poll(() => action("save").getAttribute("aria-label")).toBe("Add row");
    expect([editorPlace(), input("name").value]).toEqual([0, ""]);
  });

  it("keeps a row on screen that left the rows while it was being saved", async () => {
    const answer = later();
    const changed = vi.fn<Changed>();
    const page = await saving({ onupdate: () => answer.promise, oneditingchange: changed });
    await sent();
    await page.rerender({ rows: items.slice(1) });
    expect([editorPlace(), input("name").value]).toEqual([0, "Hammer"]);
    answer.resolve();
    await expect.poll(isOpen).toBe(false);
    expect(changed.mock.calls).toEqual([[null, { reason: "success" }]]);
  });
});

describe("a save that fails after its row has left", () => {
  it("has the editor's row to end in, and closes it then: the row is not there to be edited", async () => {
    const answer = later();
    const changed = vi.fn<Changed>();
    const page = await saving({ onupdate: () => answer.promise, oneditingchange: changed });
    await sent();
    await page.rerender({ rows: items.slice(1) });
    expect([editorPlace(), changed.mock.calls]).toEqual([0, []]);
    answer.reject(new Error("offline"));
    await expect.poll(isOpen).toBe(false);
    expect(changed.mock.calls).toEqual([[null, { reason: "unavailable" }]]);
  });
});

describe("an editor that is closed while its rules are still asked", () => {
  it("saves nothing", async () => {
    const updated = vi.fn<Updated>();
    const { rules: asked, slow } = slowRules();
    await edit({ onupdate: updated, editorSchema: asked, editing: { mode: "edit", key: 1 } });
    await ready();
    await userEvent.fill(input("name"), "Hammer");
    await expect.poll(() => action("save").disabled).toBe(false);
    slow.held = true;
    await userEvent.click(action("save"));
    await userEvent.click(action("cancel"));
    expect(isOpen()).toBe(false);
    slow.release();
    await new Promise((resolve) => {
      setTimeout(resolve, 50);
    });
    expect(updated).not.toHaveBeenCalled();
  });
});

describe("the actions of the other rows", () => {
  it("open nothing while a save is on its way", async () => {
    const answer = later();
    await saving({ oncreate: create, onupdate: () => answer.promise });
    await sent();
    expect([
      action("add").disabled,
      action("edit", 0).disabled,
      action("edit", 1).disabled,
    ]).toEqual([true, true, true]);
    answer.resolve();
    await expect.poll(isOpen).toBe(false);
    expect([action("add").disabled, action("edit", 0).disabled]).toEqual([false, false]);
  });
});
