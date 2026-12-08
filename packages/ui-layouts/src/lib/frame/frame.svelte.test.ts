import { afterEach, describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { cleanup, render } from "vitest-browser-svelte";
import { box, focused, lengthOf, marked, part, silence } from "../testing/page.fixture.js";
import Page from "./frame.fixture.svelte";
import type { FrameHandle, FramePage } from "./frame.fixture.js";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const show = (given: FramePage = {}): ReturnType<typeof render> => render(Page, given);
const scroller = (): HTMLElement => marked("box");

describe("a frame around bars and a page that scrolls inside", () => {
  it("is as tall as the screen, with the footer at its bottom and the page between the bars", async () => {
    await show({ lines: 2 });
    const [frame, header, page, footer] = ["frame", "header", "page", "footer"].map((name) =>
      box(part(name)),
    ) as [DOMRect, DOMRect, DOMRect, DOMRect];
    const gutter = lengthOf("var(--ui-gutter)", part("frame"));
    expect(frame.height).toBe(window.innerHeight);
    expect(Math.abs(frame.bottom - gutter - footer.bottom)).toBeLessThan(1);
    expect([
      Math.abs(page.top - header.bottom - gutter) < 1,
      Math.abs(footer.top - page.bottom - gutter) < 1,
    ]).toEqual([true, true]);
  });

  it("keeps its height when the page holds more: the bars stay and the page scrolls", async () => {
    await show({ lines: 40 });
    const page = part("page");
    expect(part("frame").offsetHeight).toBe(window.innerHeight);
    expect(scroller().scrollHeight).toBe(scroller().clientHeight);
    expect(page.scrollHeight).toBeGreaterThan(page.clientHeight);
    const footer = box(part("footer"));
    page.scrollTop = 400;
    expect([page.scrollTop, box(part("footer")).top]).toEqual([400, footer.top]);
  });

  it("has one gutter around a scaffold, in a box of the layout's too", async () => {
    const plain = await show({ lines: 40 });
    const [top, height] = [box(part("page")).top, part("page").offsetHeight];
    await plain.unmount();
    await show({ lines: 40, wrapped: true });
    expect([box(part("page")).top, part("page").offsetHeight]).toEqual([top, height]);
  });

  it("takes a height of its own in a box, and hands the rest and its element on", async () => {
    const page = await show({ box: "h-80", frameClass: "h-full", lines: 40, mark: "kept" });
    const frame = part("frame");
    expect([frame.offsetHeight, frame.dataset.mark]).toEqual([320, "kept"]);
    expect((page.component as unknown as FrameHandle).element()).toBe(frame);
  });
});

describe("a frame around a page that scrolls as a whole", () => {
  it("grows with it, and the footer follows the content", async () => {
    await show({ lines: 40, scroll: "page" });
    const frame = part("frame");
    expect(frame.offsetHeight).toBeGreaterThan(window.innerHeight);
    expect(scroller().scrollHeight).toBe(frame.offsetHeight);
    expect(part("page").scrollHeight).toBe(part("page").clientHeight);
    expect(box(part("footer")).top).toBeGreaterThan(window.innerHeight);
  });

  it("still fills the screen under a short page", async () => {
    await show({ lines: 1, scroll: "page" });
    const gutter = lengthOf("var(--ui-gutter)", part("frame"));
    expect(part("frame").offsetHeight).toBe(window.innerHeight);
    expect(Math.abs(window.innerHeight - gutter - box(part("footer")).bottom)).toBeLessThan(1);
  });
});

describe("the skip link of a frame", () => {
  it("is the first tab stop, shows itself there, and takes the focus to the main area", async () => {
    await show();
    const link = part("frame.skip-link");
    expect(box(link).width).toBeLessThan(2);
    await userEvent.keyboard("{Tab}");
    expect([focused(), box(link).width > 40]).toEqual(["frame.skip-link", true]);
    await userEvent.keyboard("{Enter}");
    expect([focused(), part("page").id]).toEqual(["page", "main"]);
  });

  it("leads where `mainId` says, which is the id the scaffold takes", async () => {
    const page = await show({ mainId: "content" });
    expect([part("frame.skip-link").getAttribute("href"), part("page").id]).toEqual([
      "#content",
      "content",
    ]);
    await page.rerender({ mainId: "inhalt" });
    expect([part("frame.skip-link").getAttribute("href"), part("page").id]).toEqual([
      "#inhalt",
      "inhalt",
    ]);
    await page.rerender({ skipLink: false });
    expect(document.querySelector('[data-ui="frame.skip-link"]')).toBeNull();
  });
});

describe("what a frame says in development", () => {
  it("warns of a skip link that leads nowhere, and of a page with two main areas", async () => {
    const said = vi.spyOn(console, "warn").mockImplementation(silence);
    await show({ scaffold: "none" });
    await expect.poll(() => said.mock.calls.length).toBe(1);
    expect(String(said.mock.calls.at(0)?.at(0))).toMatch(/Frame: the skip link leads to "#main"/u);
    cleanup();
    said.mockClear();
    await show({ scaffold: "two" });
    await expect.poll(() => said.mock.calls.length).toBeGreaterThan(0);
    expect(String(said.mock.calls.at(0)?.at(0))).toMatch(/more than one main landmark/u);
  });

  it("says nothing of a frame with one scaffold in it", async () => {
    const said = vi.spyOn(console, "warn").mockImplementation(silence);
    await show({ scaffold: "centered" });
    await new Promise((resolve) => {
      requestAnimationFrame(resolve);
    });
    expect(said.mock.calls).toEqual([]);
  });
});

const read = (): string[] => {
  const { path, orientation, collapsed } = marked("nav").dataset;
  return [path ?? "", orientation ?? "", collapsed ?? ""];
};

describe("the current path a frame is told", () => {
  it("reaches what is in it, and a new one without anything being made again", async () => {
    const page = await show({ currentPath: "/app" });
    const { made } = marked("nav").dataset;
    // The probe stands in the header, where a list lies in a row.
    expect(read()).toEqual(["/app", "horizontal", "false"]);
    await page.rerender({ currentPath: "/app/stock" });
    expect([...read(), marked("nav").dataset.made]).toEqual([
      "/app/stock",
      "horizontal",
      "false",
      made,
    ]);
  });
});
