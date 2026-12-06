import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { cleanup } from "vitest-browser-svelte";
import { fakeRowsSource } from "../testing.js";
import {
  announced,
  announcerReady,
  clearAnnouncements,
  part,
  parts,
  show,
  texts,
} from "../testing/page.fixture.js";
import { people, type Person } from "./table.fixture.js";

const overlay = (): HTMLElement => part("loading-overlay");
const rows = (): number => parts("table.row").length;
const loading = (): boolean => "loading" in part("table").dataset;
const names = (): string[] =>
  texts(parts("table.cell").filter((cell) => cell.dataset.column === "name"));

beforeAll(announcerReady);

afterEach(() => {
  cleanup();
  clearAnnouncements();
});

describe("a table that loads", () => {
  it("keeps its rows, says so on its root, and has a name where focus may wait", async () => {
    const page = await show({ loading: true });
    expect([loading(), "loading" in overlay().dataset, rows()]).toEqual([true, true, 3]);
    expect([overlay().getAttribute("role"), overlay().getAttribute("aria-label")]).toEqual([
      "group",
      "People",
    ]);
    await page.rerender({ loading: false });
    expect([
      loading(),
      overlay().getAttribute("role"),
      overlay().hasAttribute("aria-label"),
    ]).toEqual([false, null, false]);
  });

  it("says how many rows it has when a load ends, and nothing of those it started with", async () => {
    const page = await show();
    await page.rerender({ loading: true });
    await page.rerender({ loading: false });
    await expect.poll(() => announced()).toEqual(["3 rows"]);
    // Through the page's announcer: a table has no live region of its own.
    expect(part("table").querySelector("[aria-live], [role=status], [role=alert]")).toBeNull();
  });

  it("is no empty table while its rows are on their way", async () => {
    await show({ rows: [], loading: true });
    expect([rows(), parts("table.empty").length]).toEqual([0, 0]);
  });
});

describe("a table on a rows source", () => {
  it("shows its header and that it loads until the source has rows", async () => {
    const source = fakeRowsSource<Person>();
    await show({ rows: source });
    expect(texts(parts("table.header"))).toEqual(["Name", "City", "Age"]);
    expect([loading(), rows(), parts("table.empty").length]).toEqual([true, 0, 0]);
    source.finish(people);
    await expect.poll(() => [loading(), rows()]).toEqual([false, 3]);
    await expect.poll(() => announced()).toEqual(["3 rows"]);
  });

  it("keeps the rows it has while the source loads again, and takes the new ones", async () => {
    const source = fakeRowsSource(people);
    await show({ rows: source });
    expect([loading(), rows()]).toEqual([false, 3]);
    source.start();
    await expect.poll(() => [loading(), rows()]).toEqual([true, 3]);
    source.finish([]);
    await expect
      .poll(() => [loading(), rows(), parts("table.empty").length])
      .toEqual([false, 0, 1]);
    await expect.poll(() => announced()).toEqual(["0 rows"]);
  });
});

describe("a table without rows", () => {
  it("says so across every column, and otherwise when a filter left none", async () => {
    const page = await show({ rows: [] });
    const empty = part("table.empty");
    expect([empty.tagName, empty.getAttribute("colspan"), empty.textContent.trim()]).toEqual([
      "TD",
      "3",
      "No rows",
    ]);
    expect(part("empty-state", empty).dataset.size).toBe("md");
    await page.rerender({ filtered: true });
    expect(part("table.empty").textContent.trim()).toBe("No rows match the filter");
  });

  it("says it with what the page gives it", async () => {
    const page = await show({ rows: [], ownEmpty: true });
    expect(part("table.empty").textContent.trim()).toBe("Nobody");
    expect(parts("empty-state")).toHaveLength(0);
    await page.rerender({ filtered: true });
    expect(part("table.empty").textContent.trim()).toBe("Nobody matches");
  });
});

describe("the density of a table", () => {
  it("is that of its surroundings unless it is given one, which its empty state follows", async () => {
    const page = await show({ rows: [] });
    expect("uiDensity" in part("table").dataset).toBe(false);
    await page.rerender({ density: "compact" });
    expect(part("table").dataset.uiDensity).toBe("compact");
    expect(part("empty-state").dataset.size).toBe("sm");
  });
});

describe("the rows of a table", () => {
  it("are known by their id, and keep their element when the rows change around them", async () => {
    const page = await show();
    const bo = parts("table.row").at(1);
    const [ada, , cy] = people;
    await page.rerender({
      rows: [cy, { id: 2, name: "Bodil", city: "Ribe", age: 40 }, ada] as Person[],
    });
    expect(names()).toEqual(["Cy", "Bodil", "Ada"]);
    expect(parts("table.row").at(1)).toBe(bo);
  });

  it("are known by what `rowKey` says of them", async () => {
    const page = await show({ rowKey: (row) => row.name });
    const bo = parts("table.row").at(1);
    await page.rerender({ rows: [{ id: 9, name: "Bo", city: "Ribe", age: 40 }] });
    expect(parts("table.row").at(0)).toBe(bo);
  });
});
