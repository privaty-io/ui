import { afterEach, describe, expect, it } from "vitest";
import { userEvent } from "vitest/browser";
import { cleanup, render } from "vitest-browser-svelte";
import { box, marked, part, px } from "../testing/page.fixture.js";
import Page from "./footer.fixture.svelte";
import type { FooterPage } from "./footer.fixture.js";

afterEach(() => {
  cleanup();
});

const show = (given: FooterPage = {}): ReturnType<typeof render> => render(Page, given);

describe("a footer", () => {
  it("has its content at the start and what trails docked to the end, on one line", async () => {
    await show({ trailing: true });
    const [content, trailing, footer] = ["footer.content", "footer.trailing", "footer"].map(
      (name) => box(part(name)),
    ) as [DOMRect, DOMRect, DOMRect];
    expect(trailing.top).toBeLessThan(content.bottom);
    expect(content.left - footer.left).toBeLessThan(20);
    expect(footer.right - trailing.right).toBeLessThan(20);
  });

  it("lets what trails drop below where the two do not fit, and cuts nothing", async () => {
    await show({ trailing: true, width: "14rem" });
    const [content, trailing] = [part("footer.content"), part("footer.trailing")];
    expect(box(trailing).top).toBeGreaterThanOrEqual(box(content).bottom);
    expect([content.scrollWidth <= content.clientWidth, box(content).height > 30]).toEqual([
      true,
      true,
    ]);
  });

  it("is quiet: small and muted, with less room above and below than a tile has", async () => {
    await show();
    const [footer, tile] = [getComputedStyle(part("footer")), getComputedStyle(marked("tile"))];
    expect(px(footer.fontSize)).toBeLessThan(px(tile.fontSize));
    expect(footer.color).not.toBe(tile.color);
    expect(px(footer.paddingTop)).toBe(px(tile.paddingTop) / 2);
    expect(footer.paddingLeft).toBe(tile.paddingLeft);
  });

  it("is the content info, until it is told to be something else", async () => {
    const page = await show();
    expect(part("footer").getAttribute("role")).toBe("contentinfo");
    await page.rerender({ role: "region", label: "Cellar status" });
    expect([
      part("footer").getAttribute("role"),
      part("footer").getAttribute("aria-label"),
    ]).toEqual(["region", "Cellar status"]);
  });

  it("leaves a link in it its look and its focus ring", async () => {
    await show();
    await userEvent.keyboard("{Tab}");
    const link = getComputedStyle(marked("terms"));
    expect([document.activeElement, px(link.outlineWidth) > 0]).toEqual([marked("terms"), true]);
  });
});
