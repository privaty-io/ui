import "../testing/tailwind.fixture.css";
import { afterEach, describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { cleanup } from "vitest-browser-svelte";
import {
  column,
  focused,
  measured,
  part,
  parts,
  pointerAway,
  silence,
  texts,
} from "../testing/page.fixture.js";
import { action, edit, editorPlace, editorRow, input, isOpen } from "./editor-page.fixture.js";
import {
  basic,
  editingOf,
  items,
  type Changed,
  type Created,
  type EditorColumn,
  type Updated,
} from "./editor.fixture.js";

// Which editor is open: what opens one, what closes it, and what the page is told.

const create: Created = silence;
const update: Updated = silence;

const late = (): Element | null => editorRow().querySelector('[data-column="from"] input');
const empty = (): number => document.querySelectorAll('[data-ui="table.empty"]').length;

afterEach(async () => {
  cleanup();
  await pointerAway();
});

describe("the Add action", () => {
  it("opens the row for a new one above the first, and tells the page", async () => {
    const changed = vi.fn<Changed>();
    await edit({ oncreate: create, oneditingchange: changed });
    expect([isOpen(), action("add").disabled]).toEqual([false, false]);
    await userEvent.click(action("add"));
    expect([editorPlace(), parts("table.row").length]).toEqual([0, 4]);
    expect(editingOf()).toEqual({ mode: "create" });
    expect(changed.mock.calls).toEqual([[{ mode: "create" }, { reason: "start" }]]);
    // One editor at a time: the action waits until this one is closed.
    expect(action("add").disabled).toBe(true);
  });

  it("starts the controls at what the columns say a new row has, with the focus in the first", async () => {
    await edit({ oncreate: create });
    await userEvent.click(action("add"));
    expect([input("name").value, input("price").value, input("active").checked]).toEqual([
      "",
      "",
      true,
    ]);
    await expect.poll(() => document.activeElement).toBe(input("name"));
    // A column without a control has nothing to show of a row that is not there.
    expect(texts([...editorRow().children]).at(3)).toBe("");
  });
});

describe("the Edit action of a row", () => {
  it("puts the controls in the row's place, with the row's values", async () => {
    const changed = vi.fn<Changed>();
    await edit({ onupdate: update, oneditingchange: changed });
    await userEvent.click(action("edit", 1));
    expect([editorPlace(), parts("table.row").length]).toEqual([1, 3]);
    expect([input("name").value, input("price").value, input("active").checked]).toEqual([
      "Bellows",
      "",
      false,
    ]);
    expect(changed.mock.calls).toEqual([[{ mode: "edit", key: 2 }, { reason: "start" }]]);
    // A column without a control shows what it shows in any row, and the others are as they were.
    expect(column("id")).toEqual(["1", "2", "3"]);
    expect(column("name").filter((name) => name !== "")).toContain("Anvil");
  });

  it("moves the editor to another row, and drops what was typed in the first", async () => {
    await edit({ onupdate: update });
    await userEvent.click(action("edit", 0));
    await userEvent.fill(input("name"), "Hammer");
    await userEvent.click(action("edit", 1));
    expect([editorPlace(), input("name").value]).toEqual([2, "Chisel"]);
    await userEvent.click(action("edit", 0));
    expect([editorPlace(), input("name").value]).toEqual([0, "Anvil"]);
  });
});

describe("the Cancel action", () => {
  it("closes the editor, tells the page, and gives the focus back to what opened it", async () => {
    const changed = vi.fn<Changed>();
    await edit({ oncreate: create, onupdate: update, oneditingchange: changed });
    await userEvent.click(action("edit", 2));
    await userEvent.fill(input("name"), "Gouge");
    await userEvent.click(action("cancel"));
    expect([isOpen(), editingOf(), column("name")]).toEqual([
      false,
      null,
      items.map((item) => item.name),
    ]);
    expect(changed.mock.lastCall).toEqual([null, { reason: "cancel" }]);
    await expect.poll(() => document.activeElement).toBe(action("edit", 2));
    await userEvent.click(action("add"));
    await userEvent.click(action("cancel"));
    await expect.poll(() => document.activeElement).toBe(action("add"));
    expect(focused()).toBe("icon-button");
    expect(part("table").dataset.editing).toBeUndefined();
  });
});

describe("the table of an editor that opens, moves and closes", () => {
  it("is the element it was, with its details as they were", async () => {
    await edit({ oncreate: create, onupdate: update, detailed: true, expanded: [3] });
    const [table, scroller] = [part("table"), part("table.scroll")];
    const detail = document.querySelector('[data-test="about"]');
    const same = (): boolean[] => [
      part("table") === table,
      part("table.scroll") === scroller,
      document.querySelector('[data-test="about"]') === detail,
    ];
    await userEvent.click(action("edit", 0));
    expect([isOpen(), ...same()]).toEqual([true, true, true, true]);
    await userEvent.click(action("edit", 1));
    expect([input("name").value, ...same()]).toEqual(["Chisel", true, true, true]);
    await userEvent.click(action("cancel"));
    await userEvent.click(action("add"));
    await userEvent.click(action("cancel"));
    expect([isOpen(), ...same()]).toEqual([false, true, true, true]);
    expect(detail).toBeInstanceOf(HTMLElement);
  });
});

describe("where a table stands, sideways", () => {
  it("is kept as an editor opens on a control that is in view, and as it closes", async () => {
    const broad: EditorColumn[] = [
      { field: "id", label: "Id", width: "12rem" },
      { field: "name", label: "Name", width: "20rem", control: "text" },
      { field: "price", label: "Price", width: "20rem", control: "number" },
      { field: "active", label: "Active", width: "20rem", control: "checked" },
    ];
    await edit({ onupdate: update, columns: broad, box: "w-[44rem]" });
    await measured();
    const area = part("table.scroll");
    area.scrollLeft = 100;
    // A press by a script: a press by the pointer scrolls what it is aimed at into view first.
    action("edit", 0).click();
    await expect.poll(() => document.activeElement === input("name")).toBe(true);
    expect(area.scrollLeft).toBe(100);
    action("cancel").click();
    await expect.poll(isOpen).toBe(false);
    await expect.poll(() => document.activeElement === action("edit", 0)).toBe(true);
    expect(area.scrollLeft).toBe(100);
  });
});

describe("an action that is switched on with no way to save", () => {
  it("is not there, and the page is warned of it", async () => {
    const warned = vi.spyOn(console, "warn").mockImplementation(silence);
    await edit({ onupdate: update, creatable: true });
    await expect
      .poll(() => warned.mock.calls.map(([first]) => String(first)).join(" "))
      .toContain("creatable");
    expect([
      document.querySelector('[data-action="add"]'),
      document.querySelectorAll('[data-action="edit"]').length,
    ]).toEqual([null, 3]);
    warned.mockRestore();
  });
});

describe("the row of an open editor", () => {
  it("has its detail toggle still, which opens the detail under it", async () => {
    await edit({ onupdate: update, detailed: true, editing: { mode: "edit", key: 1 } });
    await userEvent.fill(input("name"), "Hammer");
    await userEvent.click(part("table.toggle", editorRow()));
    expect([
      document.querySelector('[data-test="about"]')?.textContent,
      part("table.detail-row").previousElementSibling === editorRow(),
      input("name").value,
    ]).toEqual(["About Anvil", true, "Hammer"]);
  });

  it("has no control for a column that came while it was open, until it is opened again", async () => {
    const more: EditorColumn[] = [...basic, { field: "from", label: "From", control: "text" }];
    const page = await edit({ onupdate: update, editing: { mode: "edit", key: 1 } });
    await userEvent.fill(input("name"), "Hammer");
    await page.rerender({ columns: more });
    expect([late(), input("name").value]).toEqual([null, "Hammer"]);
    await userEvent.click(action("cancel"));
    await userEvent.click(action("edit", 0));
    expect(late()).toBeInstanceOf(HTMLInputElement);
  });
});

describe("a table without rows", () => {
  it("says so until a row is added, and again once that is let go", async () => {
    await edit({ rows: [], oncreate: create });
    expect(empty()).toBe(1);
    await userEvent.click(action("add"));
    expect([empty(), isOpen()]).toEqual([0, true]);
    await userEvent.click(action("cancel"));
    expect(empty()).toBe(1);
  });
});

// Safari focuses nothing for a press on a button, and takes the focus from the field that had
// it. A press by a script on a field that was left is the same to every browser.
function pressAdrift(button: HTMLElement): void {
  (document.activeElement as HTMLElement).blur();
  button.click();
}

describe("a press that leaves the focus on nothing, as Safari's does", () => {
  it("has the focus handed back all the same, as Save and as Cancel close the editor", async () => {
    await edit({ oncreate: create, onupdate: update });
    await userEvent.click(action("edit", 1));
    await userEvent.fill(input("name"), "Hammer");
    await expect.poll(() => action("save").disabled).toBe(false);
    pressAdrift(action("save"));
    await expect.poll(isOpen).toBe(false);
    await expect.poll(() => document.activeElement).toBe(action("edit", 1));
    await userEvent.click(action("add"));
    await expect.poll(() => document.activeElement).toBe(input("name"));
    pressAdrift(action("cancel"));
    await expect.poll(() => document.activeElement).toBe(action("add"));
  });
});
