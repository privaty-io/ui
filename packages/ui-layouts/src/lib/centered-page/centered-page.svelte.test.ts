import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render } from "vitest-browser-svelte";
import { box, lengthOf, marked, part, px, silence } from "../testing/page.fixture.js";
import Page from "./centered-page.fixture.svelte";
import type { CenteredPagePage } from "./centered-page.fixture.js";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const show = (given: CenteredPagePage = {}): ReturnType<typeof render> => render(Page, given);
const middle = (at: DOMRect): [number, number] => [
  Math.round((at.left + at.right) / 2),
  Math.round((at.top + at.bottom) / 2),
];

const inset = (): number => px(getComputedStyle(part("centered-page.card")).paddingTop);

describe("the card of a centered page", () => {
  it("stands in the middle of the space, both ways", async () => {
    await show({ title: "Sign in" });
    const root = part("centered-page");
    expect([root.offsetHeight, root.offsetWidth]).toEqual([480, 800]);
    expect(middle(box(part("centered-page.card")))).toEqual(middle(box(root)));
  });

  it.for([
    ["sm", "20rem"],
    ["md", "24rem"],
    ["lg", "32rem"],
  ] as const)("is as wide as the token of the %s size says: %s", async ([size, width]) => {
    const page = await show({ size });
    expect([box(part("centered-page.card")).width, part("centered-page").dataset.size]).toEqual([
      lengthOf(width),
      size,
    ]);
    await page.rerender({ style: `--ui-centered-page-width-${size}: 18rem` });
    expect(box(part("centered-page.card")).width).toBe(lengthOf("18rem"));
  });

  it("is `md` wide where nothing says, and never wider than the space", async () => {
    const page = await show();
    expect(part("centered-page").dataset.size).toBe("md");
    await page.rerender({ box: "h-[30rem] w-72", size: "lg" });
    expect(box(part("centered-page.card")).width).toBe(288);
  });

  it("has more room inside than a tile, which a project may set", async () => {
    const page = await show();
    expect(inset()).toBe(4 * lengthOf("var(--ui-tile-padding)", part("centered-page")));
    await page.rerender({ style: "--ui-centered-page-padding: 3rem" });
    expect(inset()).toBe(lengthOf("3rem"));
  });
});

describe("the card as the main area", () => {
  it("is the main landmark with the main id, named by its title, which is the page's heading", async () => {
    await show({ title: "Sign in", description: "With your work account" });
    const [card, title] = [part("centered-page.card"), part("tile-header.title")];
    expect([card.getAttribute("role"), card.id, card.dataset.mark]).toEqual([
      "main",
      "main",
      "kept",
    ]);
    expect([title.tagName, title.textContent.trim(), card.getAttribute("aria-labelledby")]).toEqual(
      ["H1", "Sign in", title.id],
    );
    expect(part("tile-header.description").textContent.trim()).toBe("With your work account");
    // Larger than the heading of a pane, and wrapped where a pane's is cut.
    const style = getComputedStyle(title);
    expect([px(style.fontSize) > 14, style.whiteSpace]).toEqual([true, "normal"]);
  });

  it("takes a label where it has no title, and warns of a description without one", async () => {
    const said = vi.spyOn(console, "warn").mockImplementation(silence);
    await show({ label: "Page not found", description: "Lost" });
    const card = part("centered-page.card");
    expect([card.getAttribute("aria-label"), card.hasAttribute("aria-labelledby")]).toEqual([
      "Page not found",
      false,
    ]);
    await expect.poll(() => said.mock.calls.length).toBe(1);
    expect(String(said.mock.calls.at(0)?.at(0))).toMatch(
      /CenteredPage: a description needs a title/u,
    );
  });
});

describe("what stands under the card", () => {
  it("is a quiet line in the card's column, in the middle", async () => {
    await show({ title: "Sign in", footer: true });
    const [footer, card] = [box(part("centered-page.footer")), box(part("centered-page.card"))];
    expect(footer.top).toBeGreaterThanOrEqual(card.bottom);
    expect([footer.left, footer.right]).toEqual([card.left, card.right]);
    const style = getComputedStyle(part("centered-page.footer"));
    expect([style.textAlign, px(style.fontSize) < 16]).toEqual(["center", true]);
    // Card and line are centered together.
    const root = box(part("centered-page"));
    expect(Math.abs(card.top - root.top - (root.bottom - footer.bottom))).toBeLessThan(1);
  });
});

describe("a card that is taller than the space", () => {
  it("starts at the top, and the root scrolls down to the rest of it", async () => {
    await show({ title: "Terms", lines: 30, field: true });
    const [root, card] = [part("centered-page"), part("centered-page.card")];
    expect(box(card).top).toBe(box(root).top);
    expect(root.scrollHeight).toBeGreaterThan(root.clientHeight);
    root.scrollTop = root.scrollHeight;
    expect(Math.abs(box(card).bottom - box(root).bottom)).toBeLessThan(1);
    expect(getComputedStyle(root).overscrollBehaviorY).toBe("contain");
    // The field in it is what `Tab` stops at.
    expect("scrollStop" in root.dataset).toBe(false);
    expect(marked("email")).toBeInstanceOf(HTMLElement);
  });

  it("makes the root a tab stop where the card holds none, as a group named by the card", async () => {
    const page = await show({ title: "Terms", lines: 30 });
    const root = part("centered-page");
    await expect.poll(() => root.tabIndex).toBe(0);
    expect([root.getAttribute("role"), root.getAttribute("aria-labelledby")]).toEqual([
      "group",
      part("tile-header.title").id,
    ]);
    await page.unmount();
    await show({ label: "Terms", lines: 30 });
    await expect.poll(() => part("centered-page").tabIndex).toBe(0);
    expect(part("centered-page").getAttribute("aria-labelledby")).toBe("main");
  });
});
