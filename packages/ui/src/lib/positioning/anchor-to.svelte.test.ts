import type { ComponentProps } from "svelte";
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import Page from "./anchor-to.fixture.svelte";
import { lengthAt } from "./anchor-to.js";

type Props = ComponentProps<typeof Page>;

interface Placed {
  anchor: HTMLElement;
  floating: HTMLElement;
  at: () => DOMRect;
  rerender: (props: Props) => Promise<void>;
}

function find(name: string): HTMLElement {
  const element = document.querySelector<HTMLElement>(`[data-test="${name}"]`);
  if (!element) throw new Error(`Nothing with data-test="${name}"`);
  return element;
}

async function place(props: Props = {}): Promise<Placed> {
  const screen = await render(Page, props);
  const floating = find("floating");
  return {
    anchor: find("anchor"),
    floating,
    at: () => floating.getBoundingClientRect(),
    rerender: async (next) => {
      await screen.rerender(next);
    },
  };
}

describe("anchorTo, placing", () => {
  it.for([
    ["bottom-start", 100, 136],
    ["top-end", 60, 34],
    ["right", 186, 85],
    ["left-start", 0, 0],
  ] as const)("puts the element at %s", async ([placement, left, top]) => {
    const at = { left: 100, top: 100 };
    const far = placement === "left-start" ? { left: 200, top: 100 } : at;
    const page = await place({ options: { placement, offset: 6 }, at: far });
    const expected = placement === "left-start" ? { left: 74, top: 100 } : { left, top };
    expect(page.floating.dataset.placement).toBe(placement);
    expect(page.at().left).toBe(expected.left);
    expect(page.at().top).toBe(expected.top);
  });

  it("flips where it does not fit, and says so with the room it has there", async () => {
    const top = window.innerHeight - 50;
    const page = await place({ at: { left: 100, top }, options: { offset: 4 } });
    expect(page.floating.dataset.placement).toBe("top");
    expect(page.at().bottom).toBe(top - 4);
    const room = page.floating.style.getPropertyValue("--ui-available-height");
    expect(room).toBe(`${String(top - 4 - 8)}px`);
  });

  it("slides along the anchor to stay inside the padding, and not when told so", async () => {
    const page = await place({ at: { left: 2, top: 100 } });
    expect(page.at().left).toBe(8);
    await page.rerender({ at: { left: 2, top: 100 }, options: { viewportPadding: 20 } });
    await expect.poll(() => page.at().left).toBe(20);
    await page.rerender({ at: { left: 2, top: 100 }, options: { shift: false } });
    await expect.poll(() => page.at().left).toBe(-18);
  });
});

describe("anchorTo, what it says on the element", () => {
  it("caps the element to the room, where its recipe reads it", async () => {
    const tall = { width: 120, height: 5000 };
    const page = await place({ size: tall, at: { left: 100, top: 40 } });
    expect(page.floating.dataset.placement).toBe("bottom");
    expect(page.at().bottom).toBe(window.innerHeight - 8);
  });

  it("publishes the anchor's size and the point that faces it", async () => {
    const page = await place({ options: { placement: "bottom-start", matchAnchorWidth: true } });
    const { style } = page.floating;
    expect(style.getPropertyValue("--ui-anchor-width")).toBe("80px");
    expect(style.getPropertyValue("--ui-anchor-height")).toBe("30px");
    expect(style.getPropertyValue("--ui-transform-origin")).toBe("40px 0px");
    expect(style.minWidth).toBe("80px");
  });

  it("takes a point or a rectangle for an anchor", async () => {
    const page = await place({ rect: { x: 50, y: 70 }, options: { placement: "bottom-start" } });
    expect([page.at().left, page.at().top]).toEqual([50, 70]);
    await page.rerender({ rect: { x: 50, y: 70, width: 20, height: 10 } });
    await expect.poll(() => [page.at().left, page.at().top]).toEqual([50, 80]);
  });
});

describe("anchorTo, following", () => {
  it("follows the anchor when it moves and when it changes size", async () => {
    const page = await place({ options: { placement: "bottom-start" } });
    await page.rerender({ at: { left: 140, top: 120 }, options: { placement: "bottom-start" } });
    await expect.poll(() => [page.at().left, page.at().top]).toEqual([140, 150]);
    const anchorSize = { width: 80, height: 50 };
    await page.rerender({
      at: { left: 140, top: 120 },
      anchorSize,
      options: { placement: "bottom-start" },
    });
    await expect.poll(() => page.at().top).toBe(170);
  });

  it("follows through the scrolling of a box the anchor is in", async () => {
    const page = await place({ scrolls: true, options: { placement: "bottom-start" } });
    expect(page.at().top).toBe(130);
    find("scroller").scrollTop = 40;
    await expect.poll(() => page.at().top).toBe(90);
    find("scroller").scrollLeft = 30;
    await expect.poll(() => page.at().left).toBe(70);
  });

  it("hides while the anchor is out of view, and comes back with it", async () => {
    const page = await place({ scrolls: true });
    find("scroller").scrollTop = 400;
    await expect.poll(() => page.floating.style.visibility).toBe("hidden");
    find("scroller").scrollTop = 0;
    await expect.poll(() => page.floating.style.visibility).toBe("");
  });

  it("stays in view at the nearest edge while focus is inside it", async () => {
    const page = await place({ scrolls: true });
    find("inside").focus();
    find("scroller").scrollTop = 400;
    await expect.poll(() => page.at().top).toBe(8);
    expect(page.floating.style.visibility).toBe("");
    find("inside").blur();
    await expect.poll(() => page.floating.style.visibility).toBe("hidden");
  });

  it("places an element in the top layer the moment it is shown", async () => {
    const page = await place({ layer: true, options: { placement: "bottom-start" } });
    expect(page.floating.dataset.placement).toBeUndefined();
    page.floating.showPopover();
    await expect.poll(() => [page.at().left, page.at().top]).toEqual([100, 130]);
    page.floating.hidePopover();
  });
});

describe("anchorTo, an offset that is measured", () => {
  it("asks for an offset that is a function once, when the element is first shown", async () => {
    // A length measures as zero inside a popover that is closed.
    const offset = vi.fn(() => lengthAt(find("floating"), "0.5rem"));
    const page = await place({ layer: true, options: { placement: "bottom-end", offset } });
    expect(offset).not.toHaveBeenCalled();
    page.floating.showPopover();
    await expect.poll(() => [page.at().left, page.at().top]).toEqual([60, 138]);
    page.anchor.style.width = "100px";
    await expect.poll(() => page.at().left).toBe(80);
    expect(offset).toHaveBeenCalledOnce();
    page.floating.hidePopover();
  });
});

// Two frames: the element is observed again a frame after it was placed.
function frames(): Promise<void> {
  return new Promise((resolve) => {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        resolve();
      });
    });
  });
}

// What starts with a layer reports once by itself, the observer of its size and the one of
// its anchor, and on a machine under load that is more than two frames later. Resolves once
// nothing has been written for a few frames in a row.
async function settled(node: HTMLElement): Promise<void> {
  const written = vi.spyOn(node.style, "setProperty");
  let quiet = 0;
  let before = -1;
  await expect
    .poll(async () => {
      await frames();
      const calls = written.mock.calls.length;
      quiet = calls === before ? quiet + 1 : 0;
      before = calls;
      return quiet;
    })
    .toBeGreaterThanOrEqual(3);
  written.mockRestore();
}

describe("anchorTo, what its own placing changes", () => {
  it("changes the element's size without the browser reporting a loop", async () => {
    const errors: string[] = [];
    const note = (event: ErrorEvent): void => {
      errors.push(event.message);
      event.preventDefault();
    };
    window.addEventListener("error", note);
    const page = await place({
      layer: true,
      anchorSize: { width: 200, height: 30 },
      options: { placement: "bottom-start", matchAnchorWidth: true },
    });
    page.floating.showPopover();
    await expect.poll(() => page.at().width).toBe(200);
    await frames();
    window.removeEventListener("error", note);
    expect(errors).toEqual([]);
    page.floating.hidePopover();
  });

  it("still follows a size that changes after it was placed", async () => {
    const page = await place({ options: { placement: "top-start" } });
    await expect.poll(() => page.at().top).toBe(40);
    await frames();
    page.floating.style.height = "80px";
    await expect.poll(() => page.at().top).toBe(20);
  });

  it("is not placed again for what scrolls inside it", async () => {
    const page = await place({ options: { placement: "bottom-start" } });
    await expect.poll(() => page.at().top).toBe(130);
    const tall = document.createElement("div");
    tall.style.height = "400px";
    page.floating.append(tall);
    await settled(page.floating);
    const written = vi.spyOn(page.floating.style, "setProperty");
    page.floating.scrollTop = 40;
    await frames();
    expect(page.floating.scrollTop).toBe(40);
    expect(written).not.toHaveBeenCalled();
    window.dispatchEvent(new Event("scroll"));
    expect(written).toHaveBeenCalled();
    written.mockRestore();
  });
});

describe("anchorTo, what is scrolled inside it", () => {
  it("leaves a list that is scrolled to its end where it is when it is placed again", async () => {
    // Taller than the room under its anchor: it is cut down to that, and scrolls inside.
    const page = await place({
      options: { placement: "bottom-start" },
      size: { width: 120, height: 2000 },
    });
    await expect.poll(() => page.floating.dataset.placement).toBe("bottom-start");
    await frames();
    const list = document.createElement("div");
    list.style.cssText = "height: 100%; overflow: auto";
    const content = document.createElement("div");
    content.style.height = "3000px";
    list.append(content);
    page.floating.append(list);
    const end = 3000 - page.at().height;
    list.scrollTop = end;
    expect(list.scrollTop).toBe(end);
    // The page scrolls: the element is placed again, and measured with more room for that.
    window.dispatchEvent(new Event("scroll"));
    expect(list.scrollTop).toBe(end);
    expect(list.clientHeight).toBe(page.at().height);
  });
});
