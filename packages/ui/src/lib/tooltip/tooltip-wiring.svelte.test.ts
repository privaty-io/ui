import { afterEach, describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { byId, pointerAway, wait } from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import { tooltipPage } from "./tooltip.fixture.js";

afterEach(async () => {
  vi.restoreAllMocks();
  await pointerAway();
});

describe("Tooltip and assistive technology", () => {
  it("describes its trigger with text that is in the page whether the bubble is or not", async () => {
    const page = await tooltipPage();
    const first = page.get("first");
    const id = first.getAttribute("aria-describedby") ?? "";
    expect(byId(id)?.textContent.trim()).toBe("Saves the page");
    expect(byId(id)?.hidden).toBe(true);
    expect(first.hasAttribute("aria-labelledby")).toBe(false);
    expect(page.bubbles()).toHaveLength(0);
  });

  it("names its trigger instead, or says nothing, by relation", async () => {
    const page = await tooltipPage({ hint: { relation: "label" } });
    const first = page.get("first");
    const id = first.getAttribute("aria-labelledby") ?? "";
    expect(byId(id)?.textContent.trim()).toBe("Saves the page");
    expect(first.hasAttribute("aria-describedby")).toBe(false);
    await page.rerender({ hint: { relation: "none" } });
    expect(first.hasAttribute("aria-labelledby")).toBe(false);
    expect(first.hasAttribute("aria-describedby")).toBe(false);
  });

  it("neither opens nor says anything while disabled", async () => {
    const page = await tooltipPage({ hint: { disabled: true }, options: { disabled: true } });
    expect(page.get("first").hasAttribute("aria-describedby")).toBe(false);
    expect(page.get("second").hasAttribute("aria-description")).toBe(false);
    await userEvent.hover(page.get("first"));
    await userEvent.hover(page.get("second"));
    await page.tabTo("first");
    await wait(30);
    expect(page.bubbles()).toHaveLength(0);
  });
});

describe("The tooltip attachment", () => {
  it("is the same hint, and describes the element with its text", async () => {
    const page = await tooltipPage();
    const second = page.get("second");
    expect(second.getAttribute("aria-description")).toBe("Copy link");
    await userEvent.hover(second);
    await expect.poll(() => page.shown()).toBe("Copy link");
    const [bubble] = page.bubbles();
    expect(bubble.getAttribute("role")).toBe("tooltip");
    await userEvent.keyboard("{Escape}");
    await expect.poll(() => page.bubbles()).toHaveLength(0);
  });

  it("names the element with relation label, and takes back what it set", async () => {
    const page = await tooltipPage({ options: { relation: "label" } });
    const second = page.get("second");
    expect(second.getAttribute("aria-label")).toBe("Copy link");
    expect(second.hasAttribute("aria-description")).toBe(false);
    await page.rerender({ options: { relation: "none" } });
    expect(second.hasAttribute("aria-label")).toBe(false);
    expect(second.hasAttribute("aria-description")).toBe(false);
  });

  it.for([null, ""])("shows nothing and says nothing for the text %j", async (text) => {
    const page = await tooltipPage({ text });
    expect(page.get("second").hasAttribute("aria-description")).toBe(false);
    await userEvent.hover(page.get("second"));
    await page.tabTo("second");
    await wait(30);
    expect(page.bubbles()).toHaveLength(0);
  });

  it("follows a text that changes", async () => {
    const page = await tooltipPage({ text: "One" });
    await page.rerender({ text: "Two" });
    expect(page.get("second").getAttribute("aria-description")).toBe("Two");
    await userEvent.hover(page.get("second"));
    await expect.poll(() => page.shown()).toBe("Two");
  });
});

describe("The tooltip attachment, in the page", () => {
  it("puts its bubble in a box of its own, hidden from a screen reader, beside the element", async () => {
    // What Svelte mounts into is listened on for `click`, and NVDA says "clickable" of
    // everything inside something that is.
    const added = vi.spyOn(EventTarget.prototype, "addEventListener");
    const page = await tooltipPage();
    const second = page.get("second");
    const holder = second.nextElementSibling as HTMLElement;
    expect([holder.dataset.ui, holder.getAttribute("aria-hidden")]).toEqual([
      "tooltip.holder",
      "true",
    ]);
    expect(getComputedStyle(holder).display).toBe("contents");
    const around = second.parentElement;
    const onParent = added.mock.contexts.filter((context) => context === around);
    expect([around === null, onParent]).toEqual([false, []]);
    await userEvent.hover(second);
    await expect.poll(() => page.shown()).toBe("Copy link");
    expect(page.bubbles().at(0)?.parentElement).toBe(holder);
    await page.rerender({ text: null });
    await expect.poll(() => holder.isConnected).toBe(false);
  });
});

describe("Tooltips and other layers", () => {
  it("shows one at a time", async () => {
    const page = await tooltipPage();
    await page.tabTo("first");
    expect(page.shown()).toBe("Saves the page");
    await userEvent.hover(page.get("second"));
    await expect.poll(() => page.shown()).toBe("Copy link");
    expect(page.get("state").textContent).toBe("false");
  });

  it("goes on a popover's trigger, and stays away while that popover is open", async () => {
    const page = await tooltipPage();
    const both = page.get("both");
    expect(both.getAttribute("aria-haspopup")).toBe("dialog");
    expect(both.getAttribute("aria-description")).toBe("Opens the panel");
    await userEvent.hover(both);
    await expect.poll(() => page.shown()).toBe("Opens the panel");
    await userEvent.click(both);
    expect(both.getAttribute("aria-expanded")).toBe("true");
    await userEvent.unhover(both);
    await userEvent.hover(both);
    await wait(30);
    expect(page.bubbles()).toHaveLength(0);
  });

  it("closes no popover by opening, and Escape then closes both", async () => {
    const page = await tooltipPage();
    await userEvent.click(page.get("both"));
    await userEvent.hover(page.get("first"));
    await expect.poll(() => page.shown()).toBe("Saves the page");
    expect(page.get("panel").isConnected).toBe(true);
    await userEvent.keyboard("{Escape}");
    await expect.poll(() => page.bubbles()).toHaveLength(0);
    await expect.poll(() => page.get("both").getAttribute("aria-expanded")).toBe("false");
  });

  it("stands above its trigger, in the top layer", async () => {
    const page = await tooltipPage();
    await userEvent.hover(page.get("first"));
    await expect.poll(() => page.shown()).toBe("Saves the page");
    const [bubble] = page.bubbles();
    expect(bubble.dataset.placement).toBe("top");
    expect(bubble.matches(":popover-open")).toBe(true);
    const gap =
      page.get("first").getBoundingClientRect().top - bubble.getBoundingClientRect().bottom;
    expect(gap).toBe(4);
  });
});
