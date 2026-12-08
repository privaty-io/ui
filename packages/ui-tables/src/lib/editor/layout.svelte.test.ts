import "../testing/tailwind.fixture.css";
import { afterEach, describe, expect, it } from "vitest";
import { page as screen, userEvent } from "vitest/browser";
import { cleanup } from "vitest-browser-svelte";
import { measured, part, parts, pointerAway, px, silence } from "../testing/page.fixture.js";
import { edit, editorCell, editorRow, input, ready } from "./editor-page.fixture.js";
import type { Created, EditorColumn, EditorPage, Updated } from "./editor.fixture.js";

// How the row of an editor is drawn: its fill, the width of its cells, and what stays at the
// edges while it is open in a narrow container.

const create: Created = silence;
const update: Updated = silence;
const box = (element: Element): DOMRect => element.getBoundingClientRect();
const fill = (): string => getComputedStyle(editorCell("name")).backgroundImage;
// Rules whose one complaint is longer than a column is wide.
const wordy: NonNullable<EditorPage["editorSchema"]> = {
  "~standard": {
    version: 1,
    vendor: "test",
    validate: () => ({
      issues: [
        {
          message:
            "A name is needed here, and it has to be one that nothing else in this list has yet.",
          path: ["name"],
        },
      ],
    }),
  },
};
const stands = (element: Element | null | undefined): string =>
  element ? getComputedStyle(element).position : "missing";

const pinned: EditorColumn[] = [
  { field: "name", label: "Name", pin: "start", width: "6rem", control: "text" },
  { field: "id", label: "Id", pin: "start", width: "4rem" },
  { field: "price", label: "Price", width: "14rem", control: "number" },
  { field: "from", label: "From", width: "10rem", control: "text" },
];

afterEach(async () => {
  cleanup();
  await pointerAway();
  await screen.viewport(1000, 700);
});

describe("the row of an editor", () => {
  it("has a fill of its own, under the pointer too, which a project may set", async () => {
    const page = await edit({ onupdate: update, editing: { mode: "edit", key: 1 } });
    const plain = getComputedStyle(parts("table.cell").at(-1) as Element).backgroundImage;
    expect([fill() === "none", plain]).toEqual([false, "none"]);
    await userEvent.hover(editorCell("id"));
    expect(fill()).not.toBe("none");
    await page.rerender({ style: "--ui-table-editor-surface: rgb(1, 2, 3)" });
    const style = getComputedStyle(editorCell("name"));
    expect([style.backgroundColor, style.backgroundImage]).toEqual(["rgb(1, 2, 3)", "none"]);
  });
});

describe("the width of a cell with a control", () => {
  it("is its column's, and a least width where the column has none", async () => {
    const columns: EditorColumn[] = [
      { field: "name", label: "Name", width: "5rem", control: "text" },
      { field: "price", label: "P", control: "number" },
      { field: "id", label: "Id" },
    ];
    await edit({ onupdate: update, columns, box: "w-40", editing: { mode: "edit", key: 1 } });
    const probe = document.createElement("div");
    probe.style.width = "var(--ui-table-editor-min-width, 8rem)";
    part("table").append(probe);
    expect([box(editorCell("name")).width, box(editorCell("price")).width]).toEqual([
      80,
      box(probe).width,
    ]);
  });

  it("is none the wider for what the control says of itself, which wraps in it", async () => {
    // Two columns without a width share the room of a table as wide as its box: a long
    // line under one control would take room from the other column.
    await edit({
      oncreate: create,
      editorSchema: wordy,
      saveEnabledWhen: "always",
      editing: { mode: "create" },
      columns: [
        { field: "name", label: "Name", control: "text" },
        { field: "price", label: "Price", control: "number" },
      ],
      box: "w-[40rem]",
    });
    await ready();
    const before = Math.round(box(editorCell("name")).width);
    // An editor the page opened took no focus.
    input("name").focus();
    await userEvent.keyboard("{Enter}");
    await expect
      .poll(() => editorCell("name").querySelector('[data-ui="field.error"]'))
      .toBeInstanceOf(HTMLElement);
    const said = editorCell("name").querySelector('[data-ui="field.error"]') as HTMLElement;
    expect([
      Math.round(box(editorCell("name")).width),
      said.offsetHeight > 2 * px(getComputedStyle(said).fontSize),
    ]).toEqual([before, true]);
    // The controls of a row stand at one height, whatever one of them has under it.
    expect(getComputedStyle(editorCell("name")).verticalAlign).toBe("top");
  });
});

const middle = (element: Element | null): number => {
  const at = element?.getBoundingClientRect();
  return at ? (at.top + at.bottom) / 2 : Number.NaN;
};

describe("a control without a box", () => {
  it.for(["floating", "hidden"] as const)(
    "stands level with the middle of the boxes beside it, with %s labels",
    async (placement) => {
      await edit({
        onupdate: update,
        editing: { mode: "edit", key: 1 },
        editorLabelPlacement: placement,
      });
      const boxed = middle(editorCell("name").querySelector("[data-ui='text-input.control']"));
      const bare = middle(editorCell("active").querySelector("[data-ui='checkbox.box']"));
      expect(Math.abs(bare - boxed)).toBeLessThan(1);
    },
  );
});

describe("the header over the actions", () => {
  it("is as tall as the others, with the Add action in it", async () => {
    await edit({ oncreate: create });
    const heights = parts("table.header").map((header) => header.offsetHeight);
    expect(part("table.actions-header").offsetHeight).toBe(heights.at(0));
  });
});

describe("an editor in a container narrower than the compact width", () => {
  it("lets go of every column pinned to the start, and keeps its own actions at the end", async () => {
    await screen.viewport(420, 700);
    const given = { oncreate: create, onupdate: update, columns: pinned, box: "w-80" };
    const page = await edit({ ...given, detailed: true });
    await measured();
    const lead = (): string => stands(parts("table.header").at(0));
    expect(lead()).toBe("sticky");
    await page.rerender({ editing: { mode: "edit", key: 2 } });
    const others = parts("table.actions").filter((cell) => cell.parentElement !== editorRow());
    expect([
      lead(),
      stands(editorCell("name")),
      stands(parts("table.cell").at(0)),
      stands(part("table.actions", editorRow())),
      stands(others.at(0)),
      stands(part("table.toggle-cell")),
    ]).toEqual(["static", "static", "static", "sticky", "static", "sticky"]);
    await page.rerender({ editing: null });
    expect(lead()).toBe("sticky");
  });

  it("scrolls a control that takes the focus clear of the actions that stay", async () => {
    await screen.viewport(420, 700);
    await edit({
      onupdate: update,
      columns: pinned,
      box: "w-80",
      editing: { mode: "edit", key: 2 },
    });
    await measured();
    const area = box(part("table.scroll"));
    // A scroller stands at whole pixels, and the actions are no whole number of them wide.
    const clear = (): boolean => {
      const [from, stays] = [box(input("from")), box(part("table.actions", editorRow()))];
      return from.right - stays.left < 1 && area.left - from.left < 1;
    };
    input("from").focus();
    await expect.poll(clear).toBe(true);
    // And back: nothing stays at the start while the row is edited, so nothing is in the way.
    input("name").focus();
    await expect.poll(() => area.left - box(input("name")).left < 1).toBe(true);
    expect(part("table.scroll").scrollLeft).toBeLessThan(40);
  });
});
