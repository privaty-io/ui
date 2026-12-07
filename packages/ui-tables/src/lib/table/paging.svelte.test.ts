import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { page as screen } from "vitest/browser";
import { cleanup } from "vitest-browser-svelte";
import { fakeRowsSource } from "../testing.js";
import {
  announced,
  announcerReady,
  clearAnnouncements,
  column,
  held,
  part,
  parts,
  show,
  silence,
} from "../testing/page.fixture.js";
import {
  crowd,
  plain,
  type PageChanged,
  type PageSizeChanged,
  type Person,
} from "./table.fixture.js";

const ids = (): string => column("id").join(" ");
const summary = (): string | undefined => parts("table.row-summary").at(0)?.textContent.trim();
const go = (name: string): Promise<void> =>
  screen.getByRole("button", { name, exact: true }).click();
const numbered = [{ field: "id", label: "Id", counted: true }, ...plain];

beforeAll(announcerReady);

afterEach(() => {
  cleanup();
  clearAnnouncements();
  vi.restoreAllMocks();
});

describe("a table that is shown a page at a time", () => {
  it("shows one page, with which rows those are, under what scrolls", async () => {
    const onpagechange = vi.fn<PageChanged>();
    await show({ rows: crowd(7), columns: numbered, paginated: true, pageSize: 3, onpagechange });
    expect([ids(), summary()]).toEqual(["1 2 3", "1\u20133 of 7"]);
    const bar = part("table.pagination");
    expect([
      bar.closest('[data-ui="table.scroll"]'),
      bar.closest('[data-ui="loading-overlay"]'),
    ]).toEqual([null, null]);
    await go("Next page");
    await go("Page 3");
    expect([ids(), summary(), held().page]).toEqual(["7", "7\u20137 of 7", 3]);
    expect(onpagechange.mock.calls).toEqual([
      [2, { reason: "page" }],
      [3, { reason: "page" }],
    ]);
    // A row says where it stands among all there are, the head and the foot counted in.
    expect([
      part("table.table").getAttribute("aria-rowcount"),
      part("table.header-row").getAttribute("aria-rowindex"),
      parts("table.row").map((row) => row.getAttribute("aria-rowindex")),
      part("table.foot").querySelector("tr")?.getAttribute("aria-rowindex"),
    ]).toEqual(["9", "1", ["8"], "9"]);
    // The summary row is told the rows on screen, and every row there is.
    expect(part("table.summary").textContent.trim()).toBe("1/7");
    // Core's pagination says its page. The table adds nothing to that.
    await expect.poll(announced).toEqual(["Page 2 of 3", "Page 3 of 3"]);
  });
});

describe("the size of a page", () => {
  it("keeps the first row on screen when the size of a page changes", async () => {
    const onpagechange = vi.fn<PageChanged>();
    const onpagesizechange = vi.fn<PageSizeChanged>();
    await show({
      rows: crowd(30),
      columns: numbered,
      paginated: true,
      page: 3,
      pageSize: 5,
      pageSizeOptions: [5, 10],
      onpagechange,
      onpagesizechange,
    });
    expect(ids()).toBe("11 12 13 14 15");
    await screen.getByRole("combobox").click();
    await screen.getByRole("option", { name: "10", exact: true }).click();
    await expect.poll(ids).toBe("11 12 13 14 15 16 17 18 19 20");
    expect([held(), onpagesizechange.mock.calls, onpagechange.mock.calls]).toEqual([
      { sort: null, page: 2, pageSize: 10 },
      [[10, {}]],
      [[2, { reason: "page-size" }]],
    ]);
  });
});

describe("a page that is gone", () => {
  it("is told its page as a plain value, and holds what it wrote until it is told another", async () => {
    const onpagechange = vi.fn<PageChanged>();
    const some = { rows: crowd(7), columns: numbered, paginated: true, pageSize: 3 };
    const page = await show({ ...some, loose: true, page: 1, onpagechange });
    await go("Next page");
    expect([ids(), held().page, onpagechange.mock.calls]).toEqual([
      "4 5 6",
      1,
      [[2, { reason: "page" }]],
    ]);
    await page.rerender({ page: 3 });
    expect(ids()).toBe("7");
  });

  it("goes to the last page there is when the one it stood on is gone", async () => {
    const onpagechange = vi.fn<PageChanged>();
    const page = await show({
      rows: crowd(7),
      columns: numbered,
      paginated: true,
      page: 4,
      pageSize: 2,
      onpagechange,
    });
    expect(ids()).toBe("7");
    await page.rerender({ rows: crowd(3) });
    await expect.poll(() => [ids(), held().page]).toEqual(["3", 2]);
    expect(onpagechange.mock.calls).toEqual([[2, { reason: "correction" }]]);
  });

  it("waits for rows that are on their way before it calls a page gone", async () => {
    const rows = fakeRowsSource<Person>();
    const onpagechange = vi.fn<PageChanged>();
    await show({ rows, columns: numbered, paginated: true, page: 2, pageSize: 2, onpagechange });
    const next = part("pagination").querySelector('[aria-label="Next page"]');
    expect([held().page, summary(), next?.getAttribute("aria-disabled")]).toEqual([
      2,
      undefined,
      "true",
    ]);
    rows.finish(crowd(5));
    await expect.poll(ids).toBe("3 4");
    expect(onpagechange).not.toHaveBeenCalled();
    // The table says its rows, and the pagination that its pages are other ones now.
    await expect.poll(() => announced().toSorted()).toEqual(["5 rows", "Page 2 of 3"]);
  });
});

describe("a table whose rows are paged elsewhere", () => {
  it("shows every row it is given, and counts its pages by the total", async () => {
    const onpagechange = vi.fn<PageChanged>();
    await show({
      rows: crowd(4),
      columns: numbered,
      processing: "external",
      paginated: true,
      page: 2,
      pageSize: 3,
      total: 10,
      onpagechange,
    });
    expect([ids(), summary()]).toEqual(["1 2 3 4", "4\u20137 of 10"]);
    await go("Page 4");
    expect([ids(), held().page]).toEqual(["1 2 3 4", 4]);
    expect(onpagechange.mock.calls).toEqual([[4, { reason: "page" }]]);
  });

  it("has no pagination without a total, and says what is missing", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(silence);
    const page = await show({ rows: crowd(4), processing: "external", paginated: true });
    expect(parts("table.pagination")).toHaveLength(0);
    await expect
      .poll(() => warn.mock.calls.map(([message]) => String(message)))
      .toEqual([expect.stringContaining("needs a `total`")]);
    await page.rerender({ total: 4 });
    expect(parts("table.pagination")).toHaveLength(1);
  });

  it("says the total when its rows have loaded again", async () => {
    const page = await show({
      rows: crowd(2),
      processing: "external",
      paginated: true,
      total: 312,
      loading: true,
    });
    await page.rerender({ loading: false });
    await expect.poll(announced).toEqual(["312 rows"]);
  });
});
