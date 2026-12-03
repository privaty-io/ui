import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup } from "vitest-browser-svelte";
import { userEvent } from "vitest/browser";
import {
  dragBy,
  press,
  release,
  rest,
  swipeBy,
  touchDown,
  touchUp,
} from "../gestures/swipe.fixture.js";
import { pointerAway } from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import { sheetPage, type Staged } from "./sheet.fixture.js";

type Changed = (open: boolean, detail: { reason: string }) => void;

afterEach(async () => {
  vi.restoreAllMocks();
  cleanup();
  await pointerAway();
});

function dragging(page: Staged): boolean {
  return "dragging" in page.surface().dataset;
}

function top(page: Staged): number {
  return page.surface().getBoundingClientRect().top;
}

describe("Sheet, dragged by its handle with a mouse", () => {
  it("follows the pointer one to one, and its backdrop fades with it", async () => {
    const page = await sheetPage();
    const before = top(page);
    press(page.get("handle"));
    expect(dragging(page)).toBe(false);
    await dragBy(0, 40);
    expect(dragging(page)).toBe(true);
    expect(top(page)).toBe(before + 40);
    const height = page.surface().offsetHeight;
    const opacity = Number(getComputedStyle(page.get("backdrop")).opacity);
    expect(opacity).toBeCloseTo(1 - 40 / height, 1);
    expect(getComputedStyle(page.surface()).userSelect).toBe("none");
    release();
  });

  it("settles back when it is let go short of a third, having stopped", async () => {
    const page = await sheetPage();
    const before = top(page);
    press(page.get("handle"));
    await dragBy(0, 20);
    await rest();
    release();
    expect(dragging(page)).toBe(false);
    expect(page.state()).toBe("true");
    await expect.poll(() => top(page)).toBe(before);
    expect(page.surface().style.getPropertyValue("--ui-drag-offset")).toBe("");
  });
});

describe("Sheet, let go by a mouse", () => {
  it("closes when it is let go past a third, and when it is flicked, and reports swipe", async () => {
    const onopenchange = vi.fn<Changed>();
    const page = await sheetPage({ sheet: { onopenchange } });
    press(page.get("handle"));
    await dragBy(0, page.surface().offsetHeight / 2);
    await rest();
    release();
    await expect.poll(() => page.state()).toBe("false");
    expect(onopenchange).toHaveBeenLastCalledWith(false, { reason: "swipe" });

    await page.again();
    press(page.get("header"));
    await dragBy(0, 20);
    release();
    await expect.poll(() => page.state()).toBe("false");
    expect(onopenchange.mock.calls.filter(([to]) => !to)).toHaveLength(2);
  });

  it("hardly moves the other way, and does not close", async () => {
    const page = await sheetPage();
    const before = top(page);
    press(page.get("handle"));
    await dragBy(0, -200);
    expect(before - top(page)).toBeGreaterThan(0);
    expect(before - top(page)).toBeLessThanOrEqual(16);
    release();
    expect(page.state()).toBe("true");
  });

  it("settles back when the close is refused", async () => {
    const page = await sheetPage({ refuse: true });
    const before = top(page);
    press(page.get("handle"));
    await dragBy(0, 30);
    release();
    expect(page.state()).toBe("true");
    expect(dragging(page)).toBe(false);
    await expect.poll(() => top(page)).toBe(before);
  });
});

describe("Sheet, a drag that is not one", () => {
  it("leaves a sideways drag and a drag on the content alone", async () => {
    const page = await sheetPage();
    press(page.get("handle"));
    await dragBy(60, 10);
    expect(dragging(page)).toBe(false);
    release();
    press(page.get("body"));
    await dragBy(0, 80);
    expect(dragging(page)).toBe(false);
    release();
    expect(page.state()).toBe("true");
  });

  it("is cancelled by Escape, which then closes nothing", async () => {
    const page = await sheetPage();
    const before = top(page);
    press(page.get("handle"));
    await dragBy(0, 120);
    await userEvent.keyboard("{Escape}");
    expect(dragging(page)).toBe(false);
    expect(page.state()).toBe("true");
    release();
    expect(page.state()).toBe("true");
    await expect.poll(() => top(page)).toBe(before);
  });

  it("is cancelled when the pointer is lost", async () => {
    const page = await sheetPage();
    press(page.get("handle"));
    await dragBy(0, 120);
    release("pointercancel");
    expect(dragging(page)).toBe(false);
    expect(page.state()).toBe("true");
  });

  it("does not count as a tap on the handle, which closes the sheet", async () => {
    const page = await sheetPage();
    press(page.get("handle"));
    await dragBy(0, 12);
    await rest();
    release();
    page.get("handle").click();
    expect(page.state()).toBe("true");
    await rest();
    page.get("handle").click();
    await expect.poll(() => page.state()).toBe("false");
  });
});

describe("Sheet, swiped with a finger", () => {
  it("is taken from the browser on its content when that is at its top", async () => {
    const onopenchange = vi.fn<Changed>();
    const page = await sheetPage({ content: "long", sheet: { onopenchange } });
    const body = page.get("body");
    touchDown(body);
    const taken = await swipeBy(body, 0, 60);
    expect(taken).toBe(true);
    expect(dragging(page)).toBe(true);
    touchUp(body);
    await expect.poll(() => page.state()).toBe("false");
    expect(onopenchange).toHaveBeenLastCalledWith(false, { reason: "swipe" });
  });

  it("is left to the browser while the content can still scroll that way, and upwards", async () => {
    const page = await sheetPage({ content: "long" });
    const body = page.get("body");
    body.scrollTop = 200;
    touchDown(body);
    expect(await swipeBy(body, 0, 60)).toBe(false);
    touchUp(body);
    body.scrollTop = 0;
    touchDown(body);
    expect(await swipeBy(body, 0, -60)).toBe(false);
    touchUp(body);
    expect(dragging(page)).toBe(false);
    expect(page.state()).toBe("true");
  });
});

describe("Sheet, a finger on its heading and a second finger", () => {
  it("starts on the heading whatever the content has scrolled to", async () => {
    const page = await sheetPage({ content: "long" });
    page.get("body").scrollTop = 200;
    touchDown(page.get("header"));
    expect(await swipeBy(page.get("header"), 0, 40)).toBe(true);
    touchUp(page.get("header"), "touchcancel");
    expect(dragging(page)).toBe(false);
    expect(page.state()).toBe("true");
  });

  it("is given up when a second finger comes down", async () => {
    const page = await sheetPage();
    const body = page.get("body");
    touchDown(body);
    await swipeBy(body, 0, 60);
    expect(dragging(page)).toBe(true);
    touchDown(body, 2);
    expect(dragging(page)).toBe(false);
    touchUp(body);
    expect(page.state()).toBe("true");
  });
});
