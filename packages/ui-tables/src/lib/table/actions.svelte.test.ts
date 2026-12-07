import "../testing/tailwind.fixture.css";
import { afterEach, describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { cleanup } from "vitest-browser-svelte";
import { deletes, part, parts, question, show, texts } from "../testing/page.fixture.js";
import { people, type ColumnSpec, type Deleted } from "./table.fixture.js";

const own = (): HTMLElement[] => [
  ...document.querySelectorAll<HTMLElement>('[data-test="own-action"]'),
];
const describedBy = (element: HTMLElement | undefined): string | undefined => {
  const id = element?.getAttribute("aria-describedby") ?? "";
  return id === "" ? undefined : document.querySelector(`[id="${id}"]`)?.textContent.trim();
};
const unnamed: ColumnSpec[] = [
  { field: "name", label: "Name" },
  { field: "city", label: "City" },
];

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("the actions column", () => {
  it("is there when rows can be deleted, after the last column, under a header that says what it holds", async () => {
    await show({ ondelete: vi.fn<Deleted>() });
    const cells = [...(part("table.row").children as HTMLCollectionOf<HTMLElement>)];
    expect(cells.map((cell) => cell.dataset.ui)).toEqual([
      "table.cell",
      "table.cell",
      "table.cell",
      "table.actions",
    ]);
    expect([
      part("table.actions-header").textContent.trim(),
      part("table.actions-header").tagName,
    ]).toEqual(["Actions", "TH"]);
    expect(deletes()).toHaveLength(3);
  });

  it("is not there for a table whose rows do nothing", async () => {
    await show();
    expect([parts("table.actions"), parts("table.actions-header")]).toEqual([[], []]);
  });

  it("has a Delete with a name, described by the cell that says which row it is", async () => {
    await show({ ondelete: vi.fn<Deleted>() });
    expect(deletes().map((button) => button.getAttribute("aria-label"))).toEqual([
      "Delete",
      "Delete",
      "Delete",
    ]);
    expect(deletes().map((button) => describedBy(button))).toEqual(["Ada", "Bo", "Cy"]);
    expect(deletes().map((button) => [button.tagName, button.dataset.tone])).toEqual([
      ["BUTTON", "critical"],
      ["BUTTON", "critical"],
      ["BUTTON", "critical"],
    ]);
  });

  it("describes an action by nothing where no column is the row header", async () => {
    await show({ ondelete: vi.fn<Deleted>(), columns: unnamed });
    expect(deletes().map((button) => button.getAttribute("aria-describedby"))).toEqual([
      null,
      null,
      null,
    ]);
  });
});

describe("the `actions` snippet", () => {
  it("gives a table an actions column by itself, with the row and its key", async () => {
    await show({ ownActions: "alone" });
    expect([texts(own()), own().map((button) => button.dataset.key)]).toEqual([
      ["Open Ada", "Open Bo", "Open Cy"],
      ["1", "2", "3"],
    ]);
    expect([deletes(), part("table.actions-header").textContent.trim()]).toEqual([[], "Actions"]);
  });

  it("places the table's own actions where it renders `defaults`", async () => {
    const ondelete = vi.fn<Deleted>();
    await show({ ownActions: "beside", ondelete, confirmDelete: false });
    const cell = parts("table.actions").at(1);
    const buttons = [...(cell?.querySelectorAll("button") ?? [])];
    expect(buttons.map((button) => button.dataset.test ?? button.dataset.action)).toEqual([
      "own-action",
      "delete",
    ]);
    await userEvent.click(deletes().at(1) ?? document.body);
    expect(ondelete.mock.calls).toEqual([[people.at(1)]]);
  });

  it("leaves them out where it does not, and `defaults` renders nothing where there are none", async () => {
    await show({ ownActions: "alone", ondelete: vi.fn<Deleted>() });
    expect([own().length, deletes().length, question()]).toEqual([3, 0, null]);
    cleanup();
    await show({ ownActions: "beside" });
    expect([own().length, deletes().length]).toEqual([3, 0]);
  });
});
