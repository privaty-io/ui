import { afterEach, describe, expect, it, vi } from "vitest";
import { page as browser, userEvent } from "vitest/browser";
import { cleanup } from "vitest-browser-svelte";
import Pagination from "./pagination.svelte";
import { pointerAway, px, stage } from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import { paginationPage, type Changed } from "./pagination.fixture.js";

afterEach(async () => {
  vi.restoreAllMocks();
  cleanup();
  await browser.viewport(1000, 700);
  await pointerAway();
});

const href = (target: number): string => `#page-${String(target)}`;

const option = (label: string): HTMLElement | undefined =>
  [...document.querySelectorAll<HTMLElement>('[role="option"]')].find(
    (row) => row.textContent.trim() === label,
  );

async function choose(root: HTMLElement, label: string): Promise<void> {
  await userEvent.click(
    root.querySelector<HTMLElement>('[data-ui="select.trigger"]') as HTMLElement,
  );
  await expect.poll(() => option(label)).toBeDefined();
  await userEvent.click(option(label) as HTMLElement);
}

describe("Pagination, as links", () => {
  it("makes every control a link to its page, and writes nothing itself", async () => {
    const onpagechange = vi.fn<Changed>();
    const pagination = { pageCount: 9, firstLast: true, href, onpagechange };
    const page = await paginationPage({ pagination, initial: 9 });
    const links = [...page.root.querySelectorAll<HTMLElement>('[data-ui="pagination.list"] a')];
    expect(links.map((link) => link.getAttribute("href"))).toEqual([
      "#page-1",
      "#page-8",
      "#page-1",
      "#page-5",
      "#page-6",
      "#page-7",
      "#page-8",
      null,
      null,
      null,
    ]);
    // Without an address it is still a link, unavailable, with its place in the tab order.
    const current = page.control("Page 9");
    expect(
      [current, page.control("Next page")].map((link) => [
        link.getAttribute("role"),
        link.getAttribute("aria-disabled"),
        link.tabIndex,
        link.getAttribute("aria-current"),
      ]),
    ).toEqual([
      ["link", "true", 0, "page"],
      ["link", "true", 0, null],
    ]);
    expect(page.control("Page 8").getAttribute("role")).toBeNull();
    await userEvent.click(page.control("Page 8"));
    expect([location.hash, page.bound().page]).toEqual(["#page-8", 9]);
    expect(onpagechange).not.toHaveBeenCalled();
    history.replaceState(null, "", location.pathname + location.search);
  });
});

describe("Pagination, the size of a page", () => {
  it("offers the sizes with the one in use among them, and keeps the place when one is chosen", async () => {
    const calls: string[] = [];
    const pagination = {
      total: 312,
      pageSizeOptions: [10, 50, 100],
      onpagechange: (next: number) => calls.push(`page ${String(next)}`),
      onpagesizechange: (next: number) => calls.push(`size ${String(next)}`),
    };
    const page = await paginationPage({ pagination, initial: 3 });
    const part = page.root.querySelector<HTMLElement>('[data-ui="pagination.page-size"]');
    expect([
      part?.querySelector('[data-ui="field.label"]')?.textContent.trim(),
      part?.querySelector('[data-ui="select.value"]')?.textContent.trim(),
      part?.querySelector('[data-ui="select.clear"]'),
      page.row(),
    ]).toEqual(["Rows per page", "25", null, "< 1 2 [3] 4 5 ... 13 >"]);
    await userEvent.click(
      part?.querySelector<HTMLElement>('[data-ui="select.trigger"]') as HTMLElement,
    );
    await expect.poll(() => option("100")).toBeDefined();
    const offered = [...document.querySelectorAll('[role="option"]')].map((row) =>
      row.textContent.trim(),
    );
    expect(offered).toEqual(["10", "25", "50", "100"]);
    await userEvent.click(option("10") as HTMLElement);
    // Page 3 of 25 began at row 51, which is on page 6 of 10.
    await expect.poll(page.bound).toEqual({ page: 6, pageSize: 10 });
    await choose(page.root, "50");
    await expect.poll(page.bound).toEqual({ page: 2, pageSize: 50 });
    await choose(page.root, "100");
    expect([calls, page.row()]).toEqual([
      ["size 10", "page 6", "size 50", "page 2", "size 100", "page 1"],
      "< [1] 2 3 4 >",
    ]);
  });
});

describe("Pagination, in the room it has", () => {
  it("shows a text for the numbers where they do not fit, by the width of its own box", async () => {
    const pagination = { pageCount: 12, firstLast: true };
    const page = await paginationPage({ pagination, initial: 3, width: "19rem" });
    await expect.poll(() => page.root.dataset.layout).toBe("compact");
    expect(page.row()).toBe("<< < Page 3 of 12 > >>");
    await page.rerender({ pagination, initial: 3, width: "11rem" });
    await expect.poll(() => "trimmed" in page.root.dataset).toBe(true);
    expect(page.row()).toBe("< Page 3 of 12 >");
    await page.rerender({ pagination, initial: 3, width: "40rem" });
    await expect.poll(() => page.root.dataset.layout).toBe("full");
    expect(page.row()).toBe("<< < 1 2 [3] 4 5 ... 12 > >>");
    // A narrow screen changes nothing for a box that has the room.
    const list = page.root.querySelector('[data-ui="pagination.list"]');
    expect(list?.scrollWidth).toBeLessThanOrEqual(list?.clientWidth ?? 0);
  });

  it("measures again when what stands in the row changes", async () => {
    const page = await paginationPage({ pagination: { pageCount: 5 }, width: "18rem" });
    await expect.poll(() => page.root.dataset.layout).toBe("full");
    await page.rerender({ pagination: { pageCount: 50, siblings: 2 }, width: "18rem" });
    await expect.poll(() => page.root.dataset.layout).toBe("compact");
    expect(page.row()).toBe("< Page 1 of 50 >");
  });

  it.for(["sm", "md", "lg"] as const)("is as tall as a %s button", async (size) => {
    const page = await paginationPage({ pagination: { pageCount: 12, size }, probe: true });
    const probe = document.querySelector<HTMLElement>('[data-test="probe"]') as HTMLElement;
    const heights = ["Previous page", "Page 2", "Page 1"].map(
      (name) => page.control(name).getBoundingClientRect().height,
    );
    const height = probe.getBoundingClientRect().height;
    expect([page.root.dataset.size, heights]).toEqual([size, [height, height, height]]);
    expect(page.control("Page 2").getBoundingClientRect().width).toBe(height);
    expect(px(getComputedStyle(page.control("Page 2"), "::after").minWidth)).toBeGreaterThan(0);
  });
});

describe("Pagination, from config", () => {
  it("takes its labels, its numbers and its defaults from there", async () => {
    await stage(Pagination, [{ pageCount: 2500, page: 1234 }], {
      config: {
        locale: "da",
        defaults: { Pagination: { siblings: 0, firstLast: true, pageSizeOptions: [25, 50] } },
        labels: {
          pagination: {
            label: "Sider",
            next: "Næste side",
            page: (page) => `Side ${page}`,
            status: (page, count) => `Side ${page} af ${count}`,
            pageSize: "Rækker pr. side",
          },
        },
      },
    });
    const root = document.querySelector<HTMLElement>('[data-ui="pagination"]');
    const names = [...(root?.querySelectorAll('[data-ui="pagination.list"] button') ?? [])].map(
      (control) => control.getAttribute("aria-label"),
    );
    expect(names).toEqual([
      "First page",
      "Previous page",
      "Side 1",
      "Side 1.234",
      "Side 2.500",
      "Næste side",
      "Last page",
    ]);
    expect([
      root?.getAttribute("aria-label"),
      root?.querySelector('[data-ui="pagination.status"]')?.textContent.trim(),
      root?.querySelector('[data-ui="field.label"]')?.textContent.trim(),
    ]).toEqual(["Sider", "Side 1.234 af 2.500", "Rækker pr. side"]);
  });
});
