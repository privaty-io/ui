import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { cleanup } from "vitest-browser-svelte";
import {
  announced,
  announcerReady,
  clearAnnouncements,
  pointerAway,
  silence,
} from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import { paginationPage, type Changed } from "./pagination.fixture.js";

beforeAll(announcerReady);

beforeEach(() => {
  clearAnnouncements();
});

afterEach(async () => {
  vi.restoreAllMocks();
  cleanup();
  await pointerAway();
});

describe("Pagination, going to a page", () => {
  it("writes the page it is bound to, and tells of a change the user made only", async () => {
    const onpagechange = vi.fn<Changed>();
    const page = await paginationPage({ pagination: { pageCount: 20, onpagechange } });
    expect([page.row(), page.bound().page]).toEqual(["< [1] 2 3 4 5 ... 20 >", undefined]);
    await userEvent.click(page.control("Page 5"));
    const middle = page.control("Page 5");
    await userEvent.click(page.control("Next page"));
    expect([page.row(), page.bound().page]).toEqual(["< 1 ... 5 [6] 7 ... 20 >", 6]);
    // The slot of the current page keeps its element: the mark stays where it is, and the
    // number in it changes.
    expect([middle.getAttribute("aria-label"), middle.getAttribute("aria-current")]).toEqual([
      "Page 6",
      "page",
    ]);
    page.set(20);
    await expect.poll(page.row).toBe("< 1 ... 16 17 18 19 [20] >");
    // The current page does nothing when it is pressed.
    await userEvent.click(page.control("Page 20"));
    expect(onpagechange.mock.calls).toEqual([
      [5, {}],
      [6, {}],
    ]);
  });

  it("keeps focus on the control that was pressed, and follows a number to its new place", async () => {
    const page = await paginationPage({ pagination: { pageCount: 20 } });
    await userEvent.click(page.control("Page 5"));
    expect(page.row()).toBe("< 1 ... 4 [5] 6 ... 20 >");
    await expect.poll(() => document.activeElement).toBe(page.control("Page 5"));
    page.control("Previous page").focus();
    await userEvent.keyboard("{Enter}{Enter}{Enter}{Enter}{Enter}");
    expect([page.row(), document.activeElement === page.control("Previous page")]).toEqual([
      "< [1] 2 3 4 5 ... 20 >",
      true,
    ]);
  });
});

describe("Pagination, a control that is unavailable", () => {
  it("makes the steps unavailable at an end, and leaves them their tab stops", async () => {
    const page = await paginationPage({ pagination: { pageCount: 3, firstLast: true } });
    expect([page.row(), page.off()]).toEqual([
      "<< < [1] 2 3 > >>",
      ["First page", "Previous page"],
    ]);
    const previous = page.control("Previous page");
    expect([previous.tagName, previous.hasAttribute("disabled"), previous.tabIndex]).toEqual([
      "BUTTON",
      false,
      0,
    ]);
    await userEvent.click(previous, { force: true });
    await userEvent.click(page.control("Last page"));
    expect([page.row(), page.off(), page.bound().page]).toEqual([
      "<< < 1 2 [3] > >>",
      ["Next page", "Last page"],
      3,
    ]);
  });

  it("is unavailable as a whole when disabled, and takes focus from nothing", async () => {
    const onpagechange = vi.fn<Changed>();
    const pagination = { pageCount: 9, pageSizeOptions: [25, 50], onpagechange };
    const page = await paginationPage({ pagination, initial: 4 });
    page.control("Next page").focus();
    await page.rerender({ pagination: { ...pagination, disabled: true }, initial: 4 });
    expect(page.off()).toHaveLength(8);
    await userEvent.keyboard("{Enter}");
    await userEvent.click(page.control("Page 5"), { force: true });
    expect([document.activeElement === page.control("Page 5"), page.bound().page]).toEqual([
      true,
      4,
    ]);
    expect(onpagechange).not.toHaveBeenCalled();
    const select = page.root.querySelector<HTMLElement>('[data-ui="select"]');
    expect("readonly" in (select?.dataset ?? {})).toBe(true);
  });
});

describe("Pagination, what it is given", () => {
  it("shows one page for none, and the nearest page for one there is not", async () => {
    const page = await paginationPage({ pagination: { pageCount: 0 }, initial: 7 });
    expect([page.row(), page.off()]).toEqual(["< [1] >", ["Previous page", "Next page"]]);
    await page.rerender({ pagination: { total: 60, pageSize: 25 }, initial: 7 });
    // The page that is bound is the consumer's, and is left as it is.
    expect([page.row(), page.bound().page]).toEqual(["< 1 2 [3] >", 7]);
    await userEvent.click(page.control("Previous page"));
    expect(page.bound().page).toBe(2);
  });

  it("warns when it is told neither how many pages nor how many rows", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(silence);
    const page = await paginationPage();
    expect(page.row()).toBe("< [1] >");
    expect(String(warn.mock.lastCall?.[0])).toContain("neither pageCount nor total");
  });

  it("names its landmark and its controls, and says the page it went to", async () => {
    const page = await paginationPage({ pagination: { pageCount: 1234 }, initial: 1200 });
    expect([page.root.tagName, page.root.getAttribute("aria-label")]).toEqual([
      "NAV",
      "Pagination",
    ]);
    expect(page.row()).toBe("< 1 ... 1,199 [1,200] 1,201 ... 1,234 >");
    const gap = page.root.querySelector('[data-ui="pagination.ellipsis"]')?.parentElement;
    expect([
      page.control("Page 1,200").getAttribute("aria-current"),
      gap?.getAttribute("aria-hidden"),
    ]).toEqual(["page", "true"]);
    expect(announced()).toEqual([]);
    await userEvent.click(page.control("Next page"));
    await expect.poll(() => announced()).toEqual(["Page 1,201 of 1,234"]);
    await page.rerender({ pagination: { pageCount: 9, "aria-label": "Orders" }, initial: 1200 });
    expect(page.root.getAttribute("aria-label")).toBe("Orders");
  });
});
