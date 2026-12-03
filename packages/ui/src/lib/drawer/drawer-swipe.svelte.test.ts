import type { ComponentProps } from "svelte";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render } from "vitest-browser-svelte";
import { userEvent } from "vitest/browser";
import { dragBy, press, release, swipeBy, touchDown, touchUp } from "../gestures/swipe.fixture.js";
import { pointerAway } from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import Page from "./drawer.fixture.svelte";

type Changed = (open: boolean, detail: { reason: string }) => void;

afterEach(async () => {
  vi.restoreAllMocks();
  cleanup();
  await pointerAway();
});

function get(name: string): HTMLElement {
  const element = document.querySelector<HTMLElement>(`[data-test="${name}"], [data-ui="${name}"]`);
  if (!element) throw new Error(`Nothing named ${name}`);
  return element;
}

async function opened(props: ComponentProps<typeof Page> = {}): Promise<HTMLElement> {
  await render(Page, props);
  await userEvent.click(get("trigger"));
  await expect.poll(() => get("drawer").matches(":popover-open")).toBe(true);
  return get("drawer");
}

describe("Drawer, swiped with a finger", () => {
  it.for([
    ["right", 80, 0],
    ["left", -80, 0],
    ["top", 0, -80],
    ["bottom", 0, 80],
  ] as const)(
    "goes with the finger toward its own edge, and closes: %s",
    async ([side, dx, dy]) => {
      const onopenchange = vi.fn<Changed>();
      const panel = await opened({ drawer: { side, size: "sm", onopenchange } });
      const before = panel.getBoundingClientRect();
      const body = get("drawer.body");
      touchDown(body);
      expect(await swipeBy(body, dx, dy)).toBe(true);
      const now = panel.getBoundingClientRect();
      expect([now.left - before.left, now.top - before.top]).toEqual([dx, dy]);
      touchUp(body);
      await expect.poll(() => get("state").textContent).toBe("false");
      expect(onopenchange).toHaveBeenLastCalledWith(false, { reason: "swipe" });
    },
  );

  // Whether the page moves for it is not the swipe's to say: see `layers/page-still.ts`.
  it("does not take a swipe away from its edge, nor one across it", async () => {
    const panel = await opened();
    const body = get("drawer.body");
    touchDown(body);
    await swipeBy(body, -80, 0);
    expect("dragging" in panel.dataset).toBe(false);
    touchUp(body);
    touchDown(body);
    await swipeBy(body, 10, 80);
    expect("dragging" in panel.dataset).toBe(false);
    touchUp(body);
    expect(get("state").textContent).toBe("true");
  });
});

describe("Drawer, a swipe that is not its own", () => {
  it("scrolls content that can still scroll toward the edge, before it goes", async () => {
    await opened({ long: true });
    const body = get("drawer.body");
    body.scrollLeft = 300;
    touchDown(body);
    expect(await swipeBy(body, 80, 0)).toBe(false);
    touchUp(body);
    body.scrollLeft = 0;
    touchDown(body);
    expect(await swipeBy(body, 80, 0)).toBe(true);
    touchUp(body, "touchcancel");
    expect(get("state").textContent).toBe("true");
  });

  it("has nothing for a mouse to drag it by", async () => {
    const panel = await opened();
    press(get("drawer.header"));
    await dragBy(120, 0);
    expect("dragging" in panel.dataset).toBe(false);
    release();
    expect(get("state").textContent).toBe("true");
  });
});
