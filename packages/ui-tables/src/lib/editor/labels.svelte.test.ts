import "../testing/tailwind.fixture.css";
import { afterEach, describe, expect, it } from "vitest";
import { cleanup } from "vitest-browser-svelte";
import { header, part, parts, silence } from "../testing/page.fixture.js";
import { edit, editorCell, editorRow, input } from "./editor-page.fixture.js";
import { type EditorColumn, type Updated } from "./editor.fixture.js";

// What names a control in an editor, and what says which columns have to be filled in.

const update: Updated = silence;
const open = { onupdate: update, editing: { mode: "edit", key: 1 } } as const;

afterEach(() => {
  cleanup();
});

function field(column: string): HTMLElement {
  const found = editorCell(column).querySelector<HTMLElement>("[data-field]");
  if (!found) throw new Error(`no field in the editor of ${column}`);
  return found;
}

const row = (): number => parts("table.row").at(1)?.offsetHeight ?? 0;
const placement = (column: string): string | undefined => field(column).dataset.labelPlacement;
const named = (column: string): string =>
  field(column).querySelector('[data-ui="field.label"]')?.textContent.trim() ?? "";
const marked = (column: string): string =>
  header(column).querySelector('[data-ui="field.marker"]')?.getAttribute("aria-hidden") ?? "none";

describe("the label of a control in an editor", () => {
  it("is its column's, floating in the box, and beside the box of a checkbox", async () => {
    await edit(open);
    expect([placement("name"), placement("price"), placement("active")]).toEqual([
      "floating",
      "floating",
      "end",
    ]);
    // A required column says so in its control, with the marker a field has.
    expect([named("name"), named("price"), named("active")]).toEqual(["Name*", "Price", "Active"]);
    expect([
      input("name").getAttribute("aria-required"),
      input("price").getAttribute("aria-required"),
    ]).toEqual(["true", null]);
  });

  it("is hidden where the table says so, the one of a checkbox too, and names the control still", async () => {
    await edit({ ...open, editorLabelPlacement: "hidden" });
    expect([placement("name"), placement("price"), placement("active")]).toEqual([
      "hidden",
      "hidden",
      "hidden",
    ]);
    expect(input("name").labels?.item(0).textContent).toContain("Name");
  });

  it("makes the row taller where it floats, and leaves it as tall as it was where it is hidden", async () => {
    const page = await edit({ onupdate: update });
    const plain = row();
    await page.rerender({ editing: { mode: "edit", key: 2 } });
    expect(row()).toBeGreaterThan(plain);
    await page.rerender({ editorLabelPlacement: "hidden" });
    expect([row(), editorRow()]).toEqual([plain, parts("table.row").at(1)]);
  });
});

describe("the header of a required column", () => {
  it("has the marker and the word for it, whether an editor is open or not", async () => {
    await edit({ onupdate: update });
    expect([marked("name"), marked("price")]).toEqual(["true", "none"]);
    expect(header("name").textContent.replaceAll(/\s+/gu, " ").trim()).toBe("Name* required");
    expect(part("table.header-label").parentElement).toBe(header("name"));
  });

  it.for([
    ["a table that cannot edit", {}, "none"],
    ["a table whose editing is switched off", { onupdate: update, editable: false }, "none"],
    ["the policy that marks nothing", { onupdate: update, marker: "none" }, "none"],
    ["the policy that marks what is optional", { onupdate: update, marker: "optional" }, "true"],
  ] as const)("follows what is around it: %s", async ([, given, expected]) => {
    await edit(given);
    expect(marked("name")).toBe(expected);
  });

  it("keeps the marker beside a label that clips, and inside the control of a sortable header", async () => {
    const columns: EditorColumn[] = [
      { field: "name", label: "A long name", width: "5rem", required: true, control: "text" },
      { field: "price", label: "Price", sortable: true, required: true, control: "number" },
      { field: "id", label: "Id", required: true },
    ];
    await edit({ onupdate: update, columns });
    const [label, marker] = [...part("table.header-label", header("name")).children].map((child) =>
      child.getBoundingClientRect(),
    );
    const text = part("table.header-label", header("name")).firstElementChild;
    expect((text?.scrollWidth ?? 0) > (text?.clientWidth ?? 0)).toBe(true);
    // The marker stands after the label on its line, inside the header.
    const middle = ((marker?.top ?? 0) + (marker?.bottom ?? 0)) / 2;
    expect([
      (marker?.left ?? 0) >= (label?.right ?? 0),
      middle > (label?.top ?? 0) && middle < (label?.bottom ?? 0),
      (marker?.right ?? 0) <= header("name").getBoundingClientRect().right,
    ]).toEqual([true, true, true]);
    expect(part("table.sort", header("price")).textContent).toContain("required");
    // A column that is never edited has nothing to fill in.
    expect(marked("id")).toBe("none");
  });
});
