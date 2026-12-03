import type { ComponentProps } from "svelte";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render } from "vitest-browser-svelte";
import { userEvent } from "vitest/browser";
import DrawerPage from "../drawer/drawer.fixture.svelte";
import { sheetPage } from "../sheet/sheet.fixture.js";
import { pointerAway, px, wait } from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import { fakeViewport } from "./keyboard.fixture.js";

// The body every modal has: what scrolls between a header and a footer that stay.

afterEach(async () => {
  cleanup();
  vi.unstubAllGlobals();
  await pointerAway();
});

function one(selector: string): HTMLElement {
  const element = document.querySelector<HTMLElement>(selector);
  if (!element) throw new Error(`Nothing matches ${selector}`);
  return element;
}

async function drawerBody(props: ComponentProps<typeof DrawerPage>): Promise<HTMLElement> {
  await render(DrawerPage, props);
  await userEvent.click(one('[data-test="trigger"]'));
  await expect.poll(() => one('[data-ui="drawer"]').matches(":popover-open")).toBe(true);
  return one('[data-ui="drawer.body"]');
}

function marks(body: HTMLElement): string[] {
  const sides = ["Top", "Bottom", "Left", "Right"];
  return sides.filter((side) => `overflow${side}` in body.dataset);
}

describe("the body of a modal that has more than it shows", () => {
  // The drawer's page is wider than its body as well: only the way a body scrolls is marked.
  it("marks the edges with more beyond them, as it is scrolled", async () => {
    const body = await drawerBody({ long: true });
    await expect.poll(() => marks(body)).toEqual(["Bottom"]);
    body.scrollTop = 200;
    await expect.poll(() => marks(body)).toEqual(["Top", "Bottom"]);
    body.scrollTop = body.scrollHeight;
    await expect.poll(() => marks(body)).toEqual(["Top"]);
  });

  it("fades a marked edge, and no other", async () => {
    const body = await drawerBody({ long: true });
    await expect.poll(() => marks(body)).toEqual(["Bottom"]);
    const style = getComputedStyle(body);
    expect(style.maskImage).toContain("linear-gradient");
    expect(style.getPropertyValue("--ui-scroll-area-fade-bottom").trim()).not.toBe("");
    expect(style.getPropertyValue("--ui-scroll-area-fade-top").trim()).toBe("");
  });

  it("marks nothing on a body that fits", async () => {
    const body = await drawerBody({});
    // Past the first report of its size, which is when it is measured.
    await wait(60);
    expect(marks(body)).toEqual([]);
    expect(body.scrollHeight).toBe(body.clientHeight);
  });
});

describe("the gap between what scrolls and what stays", () => {
  it("is the header's and the footer's own, so nothing scrolls up against them", async () => {
    const body = await drawerBody({ long: true, drawer: { description: "Narrow the list" } });
    const box = body.getBoundingClientRect();
    const description = one('[data-ui="drawer.description"]').getBoundingClientRect();
    const action = one('[data-test="apply"]').getBoundingClientRect();
    expect(box.top - description.bottom).toBeCloseTo(8, 0);
    expect(action.top - box.bottom).toBeCloseTo(8, 0);
  });

  it("is taken out of the body's own padding, so nothing moves while it is at rest", async () => {
    const body = await drawerBody({});
    const style = getComputedStyle(body);
    const edges = [style.paddingTop, style.paddingBottom, style.paddingLeft, style.paddingRight];
    expect(edges).toEqual(["8px", "8px", "16px", "16px"]);
    // The first thing in the body is one padding below what the header holds, as it was.
    const header = one('[data-ui="drawer.header"]');
    const held = header.getBoundingClientRect().bottom - px(getComputedStyle(header).paddingBottom);
    expect(one('[data-test="first"]').getBoundingClientRect().top - held).toBeCloseTo(16, 0);
  });

  it("leaves the body its whole padding where no footer follows it", async () => {
    await sheetPage();
    const style = getComputedStyle(one('[data-ui="sheet.body"]'));
    expect([style.paddingTop, style.paddingBottom]).toEqual(["8px", "16px"]);
  });
});

describe("a field that takes focus in a body with faded edges", () => {
  it("is shown clear of the fade when the keyboard comes, from either side", async () => {
    const view = fakeViewport();
    const page = await sheetPage({ content: "long" });
    const body = page.get("body");
    // A field with more of the body on both sides of it.
    const field = document.createElement("input");
    const more = document.createElement("div");
    more.style.height = "2000px";
    page.get("tall").after(field, more);
    const fade = px(getComputedStyle(body).scrollPaddingBottom);
    expect(fade).toBe(24);
    field.focus({ preventScroll: true });
    body.scrollTop = 0;
    view.resize(300);
    const end = body.getBoundingClientRect().bottom - fade;
    expect(field.getBoundingClientRect().bottom).toBeLessThanOrEqual(end);
    body.scrollTop = body.scrollHeight;
    view.resize(299);
    const start = body.getBoundingClientRect().top + fade;
    expect(field.getBoundingClientRect().top).toBeGreaterThanOrEqual(start);
  });
});
