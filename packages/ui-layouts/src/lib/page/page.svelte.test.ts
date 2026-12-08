import { afterEach, describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { cleanup, render } from "vitest-browser-svelte";
import { box, lengthOf, marked, part, px, silence } from "../testing/page.fixture.js";
import Page from "./page.fixture.svelte";
import type { PagePage } from "./page.fixture.js";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const show = (given: PagePage = {}): ReturnType<typeof render> => render(Page, given);
const stop = (): boolean => "scrollStop" in part("page").dataset;
const size = (): number => px(getComputedStyle(part("page-header.title")).fontSize);

describe("a page in a box with a height", () => {
  it("fills the box, and scrolls what it holds inside its tile", async () => {
    await show({ lines: 20 });
    const page = part("page");
    expect([page.offsetHeight, page.offsetWidth]).toEqual([320, 640]);
    expect(page.scrollHeight).toBeGreaterThan(page.clientHeight);
    expect(getComputedStyle(page).overscrollBehaviorY).toBe("contain");
    expect([page.dataset.scroll, page.dataset.variant]).toEqual(["content", "surface"]);
  });

  it("is the main landmark with the id a skip link looks for, and takes the focus from one", async () => {
    await show({ button: true });
    const page = part("page");
    expect([page.getAttribute("role"), page.id, page.hasAttribute("tabindex")]).toEqual([
      "main",
      "main",
      false,
    ]);
    marked("skip").focus();
    await userEvent.keyboard("{Enter}");
    expect(document.activeElement).toBe(page);
    // Focused by the script alone: `Tab` goes on into the page, and never stops at it.
    await userEvent.keyboard("{Tab}");
    expect(document.activeElement).toBe(marked("inside"));
    expect(page.hasAttribute("tabindex")).toBe(false);
  });

  it("is a tab stop while it overflows and holds nothing to stop at, and the main area still", async () => {
    const page = await show({ lines: 20 });
    await expect.poll(stop).toBe(true);
    expect([part("page").tabIndex, part("page").getAttribute("role")]).toEqual([0, "main"]);
    await page.rerender({ lines: 2 });
    await expect.poll(stop).toBe(false);
    expect([part("page").hasAttribute("tabindex"), part("page").getAttribute("role")]).toEqual([
      false,
      "main",
    ]);
    await page.rerender({ lines: 20, button: true });
    await expect.poll(() => part("page").scrollHeight > part("page").clientHeight).toBe(true);
    expect(stop()).toBe(false);
  });
});

describe("a page that overflows and holds nothing to stop at", () => {
  it("is scrolled by the keys once it has the focus, and keeps the scroll to itself", async () => {
    await show({ lines: 30 });
    const page = part("page");
    await expect.poll(stop).toBe(true);
    marked("skip").focus();
    await userEvent.keyboard("{Tab}");
    expect(document.activeElement).toBe(page);
    await userEvent.keyboard("{PageDown}");
    await expect.poll(() => page.scrollTop).toBeGreaterThan(100);
    expect(getComputedStyle(page).overscrollBehaviorY).toBe("contain");
    expect(getComputedStyle(page).outlineWidth).not.toBe("0px");
  });

  it("takes the size of its title from a token, and its default from the theme", async () => {
    const page = await show({ title: "Inventory" });
    const usual = size();
    expect(usual).toBe(lengthOf("var(--text-ui-xl)", part("page")));
    await page.rerender({ style: "--ui-page-header-title-size: 2rem" });
    expect(size()).toBe(lengthOf("2rem"));
  });
});

describe("a page that scrolls as a whole", () => {
  // A box that is as tall as what it holds, and two with a height that scroll for it: the
  // space a page is given where the scaffold around it scrolls.
  const spaces = [
    "w-[40rem]",
    "h-80 w-[40rem] overflow-auto",
    "flex h-80 w-[40rem] flex-col overflow-auto",
  ];

  it.for(spaces)("grows with what it holds, in a box that is %s", async (given) => {
    await show({ lines: 20, scroll: "page", box: given });
    const page = part("page");
    expect(page.dataset.scroll).toBe("page");
    expect(page.offsetHeight).toBeGreaterThan(800);
    expect(page.scrollHeight).toBe(page.clientHeight);
    expect(stop()).toBe(false);
  });

  it.for(spaces.slice(1))(
    "is as tall as its space at the least, in a box that is %s",
    async (given) => {
      await show({ lines: 1, scroll: "page", box: given });
      expect(part("page").offsetHeight).toBe(320);
      expect(marked("box").scrollHeight).toBe(320);
    },
  );
});

describe("the header and the content of a page", () => {
  it("has a page header for its title, whose heading names the main area", async () => {
    await show({ title: "Inventory", description: "Everything in the cellar", actions: true });
    const [page, title] = [part("page"), part("page-header.title")];
    expect([title.tagName, title.textContent.trim()]).toEqual(["H1", "Inventory"]);
    expect(page.getAttribute("aria-labelledby")).toBe(title.id);
    expect(page.firstElementChild).toBe(part("page-header"));
    expect(part("page-header.description").textContent.trim()).toBe("Everything in the cellar");
    expect(part("page-header.actions").contains(marked("act"))).toBe(true);
  });

  it("warns of a description or actions with no title to sit beside", async () => {
    const said = vi.spyOn(console, "warn").mockImplementation(silence);
    await show({ description: "Everything in the cellar" });
    await expect.poll(() => said.mock.calls.length).toBe(1);
    expect(String(said.mock.calls.at(0)?.at(0))).toMatch(
      /Page: description and actions need a title/u,
    );
  });

  it("caps its content at a width a project sets, in the middle, and at none without", async () => {
    const page = await show();
    const [content, tile] = [(): DOMRect => box(part("page.content")), box(part("page"))];
    const inner = tile.width - 2 * px(getComputedStyle(part("page")).paddingLeft) - 2;
    expect(Math.abs(content().width - inner)).toBeLessThan(1);
    await page.rerender({ style: "--ui-page-content-width: 20rem" });
    expect(content().width).toBe(lengthOf("20rem"));
    expect(Math.abs(content().left - tile.left - (tile.right - content().right))).toBeLessThan(1);
  });

  it("hands the tile's own props on to its tile", async () => {
    await show({ flush: true });
    expect(["flush" in part("page").dataset, getComputedStyle(part("page")).paddingTop]).toEqual([
      true,
      "0px",
    ]);
  });
});

describe("a page without a tile", () => {
  it("renders what it holds onto the canvas, and is the main area still", async () => {
    await show({ bare: true, lines: 0, id: "content" });
    const page = part("page");
    expect([page.tagName, page.getAttribute("role"), page.id, "bare" in page.dataset]).toEqual([
      "DIV",
      "main",
      "content",
      true,
    ]);
    expect(document.querySelector('[data-ui="page.content"]')).toBeNull();
    expect(getComputedStyle(page).backgroundColor).toBe("rgba(0, 0, 0, 0)");
    expect([page.offsetHeight, box(marked("first")).width]).toEqual([320, 640]);
  });

  it("is arranged by its class, with its header across the columns of a grid", async () => {
    const layout = "grid grid-cols-2 content-start gap-ui-gutter";
    await show({ bare: true, lines: 0, title: "Dashboard", layout });
    const page = part("page");
    const [first, second, header] = [marked("first"), marked("second"), part("page-header")];
    expect(getComputedStyle(page).display).toBe("grid");
    expect([box(first).top, Math.round(box(second).left - box(first).right)]).toEqual([
      box(second).top,
      lengthOf("var(--ui-gutter)", page),
    ]);
    expect([box(header).width, box(header).bottom <= box(first).top]).toEqual([640, true]);
  });

  it("scrolls inside as a page with a tile does", async () => {
    await show({ bare: true, lines: 20 });
    expect(part("page").scrollHeight).toBeGreaterThan(part("page").clientHeight);
    await expect.poll(stop).toBe(true);
  });
});
