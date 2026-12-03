import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render } from "vitest-browser-svelte";
import { pointerAway } from "../testing/stage.fixture.js";
import Surface from "./swipe-surface.fixture.svelte";
import { dragBy, press, release, swipeBy, touchDown, touchUp } from "./swipe.fixture.js";

// The engine on a surface of its own. `Sheet` has the tests of a real one: its thresholds,
// a close that is refused, the backdrop that fades.

afterEach(async () => {
  cleanup();
  await pointerAway();
});

function get(name: string): HTMLElement {
  const element = document.querySelector<HTMLElement>(`[data-test="${name}"]`);
  if (!element) throw new Error(`Nothing named ${name}`);
  return element;
}

const dragging = (): boolean => "dragging" in get("surface").dataset;

describe("a swipe with a finger, toward the edge a surface came from", () => {
  it.for([
    ["right", 120, 0],
    ["left", -120, 0],
    ["top", 0, -120],
    ["bottom", 0, 120],
  ] as const)("is taken, says how far it went, and dismisses: %s", async ([toward, dx, dy]) => {
    await render(Surface, { toward });
    const body = get("body");
    touchDown(body);
    expect(await swipeBy(body, dx, dy)).toBe(true);
    expect(dragging()).toBe(true);
    const offset = get("surface").style.getPropertyValue("--ui-drag-offset");
    expect(offset).toBe(`${String(dx + dy)}px`);
    touchUp(body);
    await expect.poll(() => get("dismissed").textContent).toBe("1");
    expect(dragging()).toBe(false);
  });

  it("is left to the browser away from that edge, and across it", async () => {
    await render(Surface, { toward: "right" });
    const body = get("body");
    touchDown(body);
    expect(await swipeBy(body, -80, 0)).toBe(false);
    touchUp(body);
    touchDown(body);
    expect(await swipeBy(body, 10, 80)).toBe(false);
    touchUp(body);
    expect(dragging()).toBe(false);
    expect(get("dismissed").textContent).toBe("0");
  });
});

describe("a swipe that is not the engine's", () => {
  it("scrolls what can still scroll toward the edge, before the surface goes", async () => {
    await render(Surface, { toward: "right", long: true });
    const body = get("body");
    body.scrollLeft = 300;
    touchDown(body);
    expect(await swipeBy(body, 80, 0)).toBe(false);
    touchUp(body);
    body.scrollLeft = 0;
    touchDown(body);
    expect(await swipeBy(body, 80, 0)).toBe(true);
    touchUp(body, "touchcancel");
    expect(get("dismissed").textContent).toBe("0");
  });

  it("is a mouse's from a grip only", async () => {
    await render(Surface, { toward: "right", grip: true });
    press(get("body"));
    await dragBy(120, 0);
    expect(dragging()).toBe(false);
    release();
    press(get("grip"));
    await dragBy(120, 0);
    expect(dragging()).toBe(true);
    release();
    await expect.poll(() => get("dismissed").textContent).toBe("1");
  });
});
