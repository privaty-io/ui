import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render } from "vitest-browser-svelte";
import { userEvent } from "vitest/browser";
import { dialogPage } from "../dialog/dialog.fixture.js";
import DrawerPage from "../drawer/drawer.fixture.svelte";
import { swipeBy, touchDown, touchUp } from "../gestures/swipe.fixture.js";
import { sheetPage } from "../sheet/sheet.fixture.js";
import { pointerAway } from "../testing/stage.fixture.js";
import "../testing/tailwind.css";

afterEach(async () => {
  cleanup();
  await pointerAway();
});

function one(selector: string): HTMLElement {
  const element = document.querySelector<HTMLElement>(selector);
  if (!element) throw new Error(`Nothing matches ${selector}`);
  return element;
}

// Resolves to whether the browser was told not to scroll for the drag.
async function drag(target: Element, dx: number, dy: number, fingers = 1): Promise<boolean> {
  touchDown(target, fingers);
  const refused = await swipeBy(target, dx, dy);
  touchUp(target);
  return refused;
}

async function dialog(content: "form" | "long"): Promise<Record<"veil" | "body", HTMLElement>> {
  const page = await dialogPage({ initial: true, content });
  await expect.poll(() => page.surfaces()).toHaveLength(1);
  return { veil: one('[data-ui="dialog.backdrop"]'), body: one('[data-ui="dialog.body"]') };
}

describe("a finger on a dialog", () => {
  it("does not move the page when the dialog fits: nothing under the finger scrolls", async () => {
    const { veil, body } = await dialog("form");
    expect(veil.scrollHeight).toBe(veil.clientHeight);
    expect(await drag(body, 0, -80)).toBe(true);
    expect(await drag(body, 0, 80)).toBe(true);
    expect(await drag(veil, 0, -80)).toBe(true);
  });

  it("scrolls a dialog that is taller than its room, and only as far as it goes", async () => {
    const { veil, body } = await dialog("long");
    expect(await drag(body, 0, -80)).toBe(false);
    expect(await drag(body, 0, 80)).toBe(true);
    veil.scrollTop = veil.scrollHeight;
    expect(await drag(body, 0, -80)).toBe(true);
    expect(await drag(body, 0, 80)).toBe(false);
  });
});

describe("a finger on a dialog, where the drag is the user's own", () => {
  it("leaves two fingers, a slider and what scrolls sideways to the browser", async () => {
    const { body } = await dialog("form");
    expect(await drag(body, 0, -80, 2)).toBe(false);
    const range = document.createElement("input");
    range.type = "range";
    const wide = document.createElement("div");
    wide.style.cssText = "overflow-x:auto;width:100px";
    wide.innerHTML = '<div style="width:400px;height:20px"></div>';
    body.append(range, wide);
    expect(await drag(range, 40, 0)).toBe(false);
    expect(await drag(wide, -60, 0)).toBe(false);
    expect(await drag(wide, 0, -60)).toBe(true);
  });

  it("leaves a selection that is being adjusted to the browser", async () => {
    const page = await dialogPage({ initial: true, content: "form" });
    await expect.poll(() => page.surfaces()).toHaveLength(1);
    const field = page.get("first") as HTMLInputElement;
    field.value = "Some text";
    field.focus();
    field.setSelectionRange(2, 2);
    expect(await drag(field, 0, -40)).toBe(true);
    field.setSelectionRange(0, 4);
    expect(await drag(field, 0, -40)).toBe(false);
    field.setSelectionRange(0, 0);
    const done = page.get("done");
    getSelection()?.selectAllChildren(done);
    expect(await drag(done, 0, -40)).toBe(false);
    getSelection()?.removeAllRanges();
    expect(await drag(done, 0, -40)).toBe(true);
  });

  it("leaves the page to the finger again when it has closed", async () => {
    const page = await dialogPage({ initial: true });
    await expect.poll(() => page.surfaces()).toHaveLength(1);
    page.set(false);
    await expect.poll(() => document.querySelector('[data-ui="dialog"]')).toBeNull();
    expect(await drag(page.get("trigger"), 0, -80)).toBe(false);
  });
});

// WebKit hands a drag on a scroller with nothing to scroll on to the page, whatever its
// overscroll behavior says. A finger that goes down on a sheet is its swipe, so these go up.
describe("a finger on a sheet", () => {
  it("does not move the page from a body with nothing to scroll, nor from the rest of it", async () => {
    await sheetPage();
    const body = one('[data-ui="sheet.body"]');
    expect(body.scrollHeight).toBe(body.clientHeight);
    expect(await drag(body, 0, -80)).toBe(true);
    expect(await drag(one('[data-ui="sheet.header"]'), 0, -80)).toBe(true);
    expect(await drag(one('[data-ui="sheet.backdrop"]'), 0, -80)).toBe(true);
  });

  it("lets a body that has more scroll", async () => {
    await sheetPage({ content: "long" });
    expect(await drag(one('[data-ui="sheet.body"]'), 0, -80)).toBe(false);
  });
});

async function drawer(long: boolean): Promise<void> {
  await render(DrawerPage, { long });
  await userEvent.click(one('[data-test="trigger"]'));
  await expect.poll(() => one('[data-ui="drawer"]').matches(":popover-open")).toBe(true);
}

describe("a finger on a drawer", () => {
  it("does not move the page from a body with nothing to scroll, nor from the rest of it", async () => {
    await drawer(false);
    const body = one('[data-ui="drawer.body"]');
    expect(body.scrollHeight).toBe(body.clientHeight);
    expect(await drag(body, 0, -80)).toBe(true);
    expect(await drag(body, 0, 80)).toBe(true);
    expect(await drag(one('[data-ui="drawer.header"]'), 0, -80)).toBe(true);
    expect(await drag(one('[data-ui="drawer.backdrop"]'), 0, -80)).toBe(true);
  });

  it("lets a body that has more scroll", async () => {
    await drawer(true);
    expect(await drag(one('[data-ui="drawer.body"]'), 0, -80)).toBe(false);
    expect(await drag(one('[data-ui="drawer.footer"]'), 0, -80)).toBe(true);
  });
});
