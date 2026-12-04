import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup } from "vitest-browser-svelte";
import { userEvent } from "vitest/browser";
import { pointerAway } from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import { press, selectPage, type PageProps, type Staged, type Opened } from "./select.fixture.js";

afterEach(async () => {
  cleanup();
  await pointerAway();
});

const many = Array.from({ length: 40 }, (_, index) => `Item ${index + 1}`);

function boxes(page: Staged): { popup: DOMRect; box: DOMRect } {
  const popup = (page.surface() ?? document.body).getBoundingClientRect();
  const box = (page.part("select.control") ?? document.body).getBoundingClientRect();
  return { popup, box };
}

/** Whether the row is wholly inside what the list shows. */
function inView(page: Staged, label: string): boolean {
  const list = (page.part("select.listbox") ?? document.body).getBoundingClientRect();
  const row = page.row(label).getBoundingClientRect();
  return row.top >= list.top - 0.5 && row.bottom <= list.bottom + 0.5;
}

async function placed(style: string, props: PageProps = {}) {
  const page = await selectPage(props);
  page.root.style.cssText = style;
  await page.open();
  // It is placed when the browser first reports its size, which is a frame after it is shown.
  await expect.poll(() => page.surface()?.dataset.placement).toBeDefined();
  return page;
}

describe("Select, where its list stands", () => {
  it("is under the box, from its start, and as wide as the box", async () => {
    const page = await placed("width: 320px; margin: 40px");
    const { popup, box } = boxes(page);
    expect(popup.top - box.bottom).toBeCloseTo(4, 0);
    expect(page.surface()?.dataset.placement).toBe("bottom-start");
    expect(popup.left).toBeCloseTo(box.left, 0);
    expect(popup.width).toBeCloseTo(box.width, 0);
  });

  it("is wider than a narrow box where an option needs it, up to its limit", async () => {
    const long = "An option whose label needs a good deal more room than the box has";
    const page = await placed("width: 120px; margin: 40px", {
      select: { options: ["Short", long] },
    });
    const { popup, box } = boxes(page);
    expect(popup.width).toBeGreaterThan(box.width + 100);
    expect(popup.width).toBeLessThanOrEqual(384.5);
    expect(popup.left).toBeCloseTo(box.left, 0);
  });

  it("goes above the box where there is no room below", async () => {
    const page = await placed("position: fixed; bottom: 8px; left: 8px; width: 240px");
    const { popup, box } = boxes(page);
    expect(popup.bottom).toBeLessThanOrEqual(box.top);
    expect(page.surface()?.dataset.placement).toBe("top-start");
  });

  it("stays inside the viewport at its end", async () => {
    const long = "An option whose label needs a good deal more room than the box has";
    const page = await placed("position: fixed; top: 8px; right: 8px; width: 120px", {
      select: { options: ["Short", long] },
    });
    const { popup } = boxes(page);
    expect(popup.right).toBeLessThanOrEqual(document.documentElement.clientWidth);
    expect(popup.left).toBeGreaterThanOrEqual(0);
  });

  it("takes the placement and the offset it is given", async () => {
    const page = await placed("width: 200px; margin-left: 300px", {
      select: { placement: "bottom-end", offset: 20, options: ["Short", "A much longer option"] },
    });
    const { popup, box } = boxes(page);
    expect(popup.top - box.bottom).toBeCloseTo(20, 0);
    expect(popup.right).toBeCloseTo(box.right, 0);
  });
});

describe("Select, a list longer than it shows", () => {
  it("shows about eight rows, and scrolls the rest", async () => {
    const page = await selectPage({ select: { options: many } });
    await page.open();
    const list = page.part("select.listbox") ?? document.body;
    const row = page.row("Item 1").getBoundingClientRect().height;
    expect(list.scrollHeight).toBeGreaterThan(list.clientHeight);
    const shown = list.clientHeight / row;
    expect(shown).toBeGreaterThan(8);
    expect(shown).toBeLessThan(9.5);
    expect(getComputedStyle(page.surface() ?? document.body).overflowY).not.toBe("auto");
  });

  it("opens with the chosen option in view", async () => {
    const page = await selectPage({ initial: "Item 30", select: { options: many } });
    await page.open();
    await expect.poll(() => inView(page, "Item 30")).toBe(true);
    expect(page.active()).toBe("Item 30");
  });

  it("keeps the active row in view as the keys move it", async () => {
    const page = await selectPage({ select: { options: many } });
    page.trigger.focus();
    await press("{Enter}");
    await press("{PageDown}{PageDown}");
    await expect.poll(() => inView(page, "Item 21")).toBe(true);
    await press("{End}");
    await expect.poll(() => inView(page, "Item 40")).toBe(true);
    await press("{Home}");
    await expect.poll(() => inView(page, "Item 1")).toBe(true);
  });

  it("does not move the highlight for a pointer that rests where the list scrolls by", async () => {
    const page = await selectPage({ select: { options: many } });
    await page.open();
    await userEvent.hover(page.row("Item 3"));
    await expect.poll(() => page.active()).toBe("Item 3");
    page.trigger.focus();
    await press("{End}");
    await expect.poll(() => inView(page, "Item 40")).toBe(true);
    expect(page.active()).toBe("Item 40");
  });
});

// A point of the page that the list does not cover.
const aside = { x: 900, y: 600 };

describe("Select, what closes its list", () => {
  it("closes for a press outside, and for focus that goes elsewhere", async () => {
    const onopenchange = vi.fn<Opened>();
    const page = await selectPage({ select: { onopenchange } });
    await page.open();
    await userEvent.click(document.body, { position: aside });
    await expect.poll(() => page.isOpen()).toBe(false);
    expect(onopenchange).toHaveBeenLastCalledWith(false, { reason: "outside-press" });
    await page.open();
    page.get("after").focus();
    await expect.poll(() => page.isOpen()).toBe(false);
    expect(onopenchange).toHaveBeenLastCalledWith(false, { reason: "focus-out" });
  });

  it("stays open where it is told to", async () => {
    const page = await selectPage({
      select: { closeOnOutsidePress: false, closeOnFocusOut: false, closeOnEscape: false },
    });
    await page.open();
    await userEvent.click(document.body, { position: aside });
    page.get("after").focus();
    page.trigger.focus();
    await press("{Escape}");
    expect(page.isOpen()).toBe(true);
  });
});

describe("Select, where its list is written", () => {
  it("is in the page only while it is open, unless it is kept", async () => {
    const page = await selectPage();
    expect(page.container.querySelector('[id$="-popup"]')).toBeNull();
    await page.open();
    await press("{Escape}");
    await expect.poll(() => page.container.querySelector('[id$="-popup"]')).toBeNull();
    await page.rerender({ select: { keepMounted: true } });
    await page.open();
    await press("{Escape}");
    await expect.poll(() => page.isOpen()).toBe(false);
    const kept = page.container.querySelector<HTMLElement>('[id$="-popup"]');
    expect(kept?.inert).toBe(true);
  });

  it("is written inside the field, whose size it takes", async () => {
    const page = await selectPage({ select: { size: "sm" } });
    await page.open();
    expect(page.root.contains(page.surface())).toBe(true);
    const small = page.row("Apple").getBoundingClientRect().height;
    await press("{Escape}");
    await page.rerender({ select: { size: "lg" } });
    await page.open();
    expect(page.row("Apple").getBoundingClientRect().height).toBeGreaterThan(small);
  });
});
