import { tick } from "svelte";
import { afterEach, describe, expect, it } from "vitest";
import { cleanup } from "vitest-browser-svelte";
import { userEvent } from "vitest/browser";
import { pointerAway } from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import { dialogPage, type Staged } from "./dialog.fixture.js";

afterEach(async () => {
  cleanup();
  await pointerAway();
});

function part(page: Staged, name: string): HTMLElement {
  const element = name === "surface" ? page.root() : page.part(name);
  if (!element) throw new Error(`No ${name}`);
  return element;
}

async function tall(props: Parameters<typeof dialogPage>[0] = {}): Promise<Staged> {
  const page = await dialogPage({ content: "long", footed: true, initial: true, ...props });
  await expect.poll(() => page.surfaces()).toHaveLength(1);
  return page;
}

// The test page is 700 tall, and the long content 3000.
describe("Dialog, taller than the screen", () => {
  it("is as tall as its content, and starts at the top", async () => {
    const page = await tall();
    const box = part(page, "surface").getBoundingClientRect();
    expect(box.top).toBe(16);
    expect(box.height).toBeGreaterThan(3000);
    const body = part(page, "body");
    expect(body.scrollHeight).toBe(body.clientHeight);
  });

  it("scrolls as a whole in its backdrop, to a margin under its end", async () => {
    const page = await tall();
    const veil = part(page, "backdrop");
    const surface = part(page, "surface");
    expect(getComputedStyle(veil).overscrollBehaviorY).toBe("contain");
    veil.scrollTop = veil.scrollHeight;
    expect(Math.round(surface.getBoundingClientRect().bottom)).toBe(window.innerHeight - 16);
    expect(part(page, "header").getBoundingClientRect().bottom).toBeLessThan(0);
    // The veil is still over the whole page.
    const box = veil.getBoundingClientRect();
    expect([box.top, box.height]).toEqual([0, window.innerHeight]);
    expect(document.documentElement.scrollTop).toBe(0);
  });

  it("holds nothing back in its body: a scroll that starts there moves the dialog", async () => {
    const page = await tall();
    const body = getComputedStyle(part(page, "body"));
    expect([body.overscrollBehaviorY, body.touchAction]).toEqual(["auto", "auto"]);
    expect(getComputedStyle(part(page, "surface")).touchAction).toBe("auto");
  });
});

describe("Dialog, taller than the screen, as it is used", () => {
  it("brings the other end into sight when Tab goes around", async () => {
    const page = await tall();
    const veil = part(page, "backdrop");
    page.get("save").focus();
    veil.scrollTop = veil.scrollHeight;
    await userEvent.keyboard("{Tab}");
    expect(document.activeElement).toBe(part(page, "close"));
    expect(part(page, "close").getBoundingClientRect().top).toBeGreaterThanOrEqual(0);
  });

  it("starts at the top again each time it opens", async () => {
    const page = await tall({ dialog: { keepMounted: true } });
    part(page, "backdrop").scrollTop = 900;
    page.set(false);
    await expect.poll(() => page.surfaces()).toHaveLength(0);
    await expect.poll(() => getComputedStyle(part(page, "backdrop")).display).toBe("none");
    page.set(true);
    await expect.poll(() => page.surfaces()).toHaveLength(1);
    expect(part(page, "backdrop").scrollTop).toBe(0);
    expect(part(page, "surface").contains(document.activeElement)).toBe(true);
  });
});

describe("Dialog, a press on its backdrop", () => {
  it("closes it beside the dialog, and not on the scrollbar", async () => {
    const page = await tall();
    const veil = part(page, "backdrop");
    const down = (clientX: number): void => {
      const init = { bubbles: true, button: 0, clientX, clientY: 300 };
      veil.dispatchEvent(new PointerEvent("pointerdown", init));
    };
    // Past the content box: where a scrollbar that takes room is.
    down(veil.clientWidth + 2);
    await tick();
    expect(page.state()).toBe("true false false");
    down(5);
    await expect.poll(() => page.state()).toBe("false false false");
  });
});

describe("Dialog, with a height limit of its own", () => {
  it("scrolls its body between a header and a footer that stay", async () => {
    const page = await tall({ dialog: { class: "max-h-full" } });
    const box = part(page, "surface").getBoundingClientRect();
    expect([box.top, box.height]).toEqual([16, window.innerHeight - 32]);
    const body = part(page, "body");
    expect(body.scrollHeight).toBeGreaterThan(body.clientHeight);
    body.scrollTop = 500;
    expect(part(page, "header").getBoundingClientRect().top).toBeGreaterThanOrEqual(box.top);
    expect(part(page, "footer").getBoundingClientRect().bottom).toBeLessThanOrEqual(box.bottom);
    const veil = part(page, "backdrop");
    expect(veil.scrollHeight).toBe(veil.clientHeight);
  });
});
