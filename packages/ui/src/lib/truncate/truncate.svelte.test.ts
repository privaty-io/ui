import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup } from "vitest-browser-svelte";
import { userEvent } from "vitest/browser";
import { pointerAway, px, wait } from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import { coarsePointer, long, truncatePage } from "./truncate.fixture.js";

afterEach(async () => {
  vi.restoreAllMocks();
  cleanup();
  await pointerAway();
});

describe("Truncate, the clipping", () => {
  it("clips one line with an ellipsis, and never widens what it is in", async () => {
    const page = await truncatePage();
    const style = getComputedStyle(page.root());
    expect([style.textOverflow, style.whiteSpace, style.overflowX]).toEqual([
      "ellipsis",
      "nowrap",
      "hidden",
    ]);
    expect(page.root().getBoundingClientRect().width).toBe(120);
    expect(page.root().getBoundingClientRect().height).toBe(px(style.lineHeight));
    expect(page.get("box").scrollWidth).toBe(page.get("box").clientWidth);
    expect("lines" in page.root().dataset).toBe(false);
  });

  it("clips several lines on the last of them", async () => {
    const page = await truncatePage({ truncate: { lines: 2 } });
    const style = getComputedStyle(page.root());
    expect(page.root().dataset.lines).toBe("2");
    expect(page.root().getBoundingClientRect().height).toBe(px(style.lineHeight) * 2);
    expect(style.getPropertyValue("-webkit-line-clamp")).toBe("2");
    expect(page.get("box").scrollWidth).toBe(page.get("box").clientWidth);
  });
});

describe("Truncate, what it measures", () => {
  it("follows the width and the text", async () => {
    const page = await truncatePage();
    await page.rerender({ width: "900px" });
    await expect.poll(page.clipped).toBe(false);
    await page.rerender({ width: "120px" });
    await expect.poll(page.clipped).toBe(true);
    await page.rerender({ width: "120px", content: "Short" });
    await expect.poll(page.clipped).toBe(false);
    await page.rerender({ width: "120px", content: long });
    await expect.poll(page.clipped).toBe(true);
    await page.rerender({ width: "120px", truncate: { lines: 9 } });
    await expect.poll(page.clipped).toBe(false);
  });

  it("measures again when a font has arrived, which changes no box", async () => {
    const page = await truncatePage();
    // Past the first measurement of its size, which would see the change as well.
    await wait(60);
    // What a narrower font does: the text fits, and nothing that is watched has changed.
    page.get("box").style.letterSpacing = "-0.5em";
    await wait(60);
    expect(page.clipped()).toBe(true);
    document.fonts.dispatchEvent(new Event("loadingdone"));
    await expect.poll(page.clipped).toBe(false);
  });

  it("gives the whole text to a selection", async () => {
    const page = await truncatePage();
    getSelection()?.selectAllChildren(page.root());
    expect(getSelection()?.toString().trim()).toBe(long);
    getSelection()?.removeAllRanges();
  });
});

describe("Truncate, text that fits", () => {
  it("is plain text: no tab stop and no tooltip", async () => {
    const page = await truncatePage({ width: "900px" }, true);
    expect(page.root().hasAttribute("tabindex")).toBe(false);
    page.get("before").focus();
    await userEvent.keyboard("{Tab}");
    expect(document.activeElement).toBe(page.get("after"));
    await userEvent.hover(page.root());
    await wait(380);
    expect(page.bubble()).toBeNull();
    expect(document.querySelector('[data-ui="tooltip"]')).toBeNull();
  });
});

describe("Truncate, clipped", () => {
  it("is a tab stop that shows the whole text, and hides it for Escape", async () => {
    const page = await truncatePage();
    expect(page.root().getAttribute("tabindex")).toBe("0");
    expect(page.root().hasAttribute("role")).toBe(false);
    page.get("before").focus();
    await userEvent.keyboard("{Tab}");
    expect(document.activeElement).toBe(page.root());
    await expect.poll(() => page.bubble()?.textContent.trim()).toBe(long);
    expect(page.bubble()?.dataset.placement).toBe("top-start");
    const described = ["title", "aria-describedby", "aria-description", "aria-label"];
    expect(described.filter((name) => page.root().hasAttribute(name))).toEqual([]);
    await userEvent.keyboard("{Escape}");
    await expect.poll(page.bubble).toBeNull();
  });

  it("shows the whole text when the pointer rests on it", async () => {
    const page = await truncatePage();
    await userEvent.hover(page.root());
    await expect.poll(() => page.bubble()?.textContent.trim()).toBe(long);
    const left = Math.round(page.bubble()?.getBoundingClientRect().left ?? -1);
    expect(left).toBe(Math.round(page.root().getBoundingClientRect().left));
  });

  it("is no tab stop without focusable, and shows nothing without tooltip", async () => {
    const page = await truncatePage({ truncate: { focusable: false } });
    expect(page.root().hasAttribute("tabindex")).toBe(false);
    await userEvent.hover(page.root());
    await expect.poll(() => page.bubble()?.textContent.trim()).toBe(long);
    await pointerAway();
    await page.rerender({ truncate: { tooltip: false } });
    await expect.poll(() => page.root().getAttribute("tabindex")).toBe("0");
    page.get("before").focus();
    await userEvent.keyboard("{Tab}");
    expect(document.activeElement).toBe(page.root());
    await wait(80);
    expect(document.querySelector('[data-ui="tooltip"]')).toBeNull();
  });
});

describe("Truncate inside something pressable", () => {
  it.for(["link", "button"] as const)(
    "borrows a %s for the tooltip and the focus",
    async (inside) => {
      const page = await truncatePage({ inside });
      expect(page.root().hasAttribute("tabindex")).toBe(false);
      // A button's label gives way, so the text inside it is what clips.
      const host = page.get("host").getBoundingClientRect();
      expect(host.width).toBe(120);
      expect(page.root().getBoundingClientRect().right).toBeLessThanOrEqual(host.right);
      page.get("before").focus();
      await userEvent.keyboard("{Tab}");
      expect(document.activeElement).toBe(page.get("host"));
      await expect.poll(() => page.bubble()?.textContent.trim()).toBe(long);
      const left = Math.round(page.bubble()?.getBoundingClientRect().left ?? -1);
      expect(left).toBe(Math.round(page.root().getBoundingClientRect().left));
      // The bubble stands inside the host, whose name is its content: both screen readers
      // read the text twice while a bubble that is not hidden shows.
      expect(page.get("host").contains(page.bubble())).toBe(true);
      expect(page.bubble()?.getAttribute("aria-hidden")).toBe("true");
      await userEvent.keyboard("{Tab}");
      expect(document.activeElement).toBe(page.get("after"));
    },
  );
});

describe("Truncate on a coarse pointer", () => {
  it("opens in place for a tap, and clips again for the next", async () => {
    coarsePointer();
    const page = await truncatePage();
    const line = page.root().getBoundingClientRect().height;
    await userEvent.click(page.root());
    expect("expanded" in page.root().dataset).toBe(true);
    expect(page.root().getBoundingClientRect().height).toBeGreaterThan(line * 2);
    expect(page.root().scrollWidth).toBe(page.root().clientWidth);
    expect(page.clipped()).toBe(true);
    await userEvent.click(page.root());
    expect("expanded" in page.root().dataset).toBe(false);
    expect(page.root().getBoundingClientRect().height).toBe(line);
  });

  it("opens every line of a text that shows several", async () => {
    coarsePointer();
    const page = await truncatePage({ truncate: { lines: 2 } });
    const two = page.root().getBoundingClientRect().height;
    await userEvent.click(page.root());
    expect(page.root().getBoundingClientRect().height).toBeGreaterThan(two);
    expect(page.root().scrollHeight).toBe(page.root().clientHeight);
  });

  it("leaves the tap to what the text is the label of, and text that fits alone", async () => {
    coarsePointer();
    const page = await truncatePage({ inside: "button" });
    await userEvent.click(page.root());
    expect("expanded" in page.root().dataset).toBe(false);
    expect(page.get("presses").textContent).toBe("1");
    cleanup();
    const fitting = await truncatePage({ width: "900px" }, true);
    await userEvent.click(fitting.root());
    expect("expanded" in fitting.root().dataset).toBe(false);
  });

  it("does not open for a press with a mouse, and listens for none", async () => {
    // NVDA calls whatever listens for a click "clickable", and says so before the text.
    const added = vi.spyOn(EventTarget.prototype, "addEventListener");
    const page = await truncatePage();
    const listening = added.mock.calls.filter(
      ([type], index) => type === "click" && added.mock.contexts.at(index) === page.root(),
    );
    expect(listening).toEqual([]);
    await userEvent.click(page.root());
    expect("expanded" in page.root().dataset).toBe(false);
  });
});
