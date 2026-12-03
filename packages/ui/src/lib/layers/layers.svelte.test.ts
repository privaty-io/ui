import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render } from "vitest-browser-svelte";
import { userEvent } from "vitest/browser";
import { pointerAway } from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import Page from "./layers.fixture.svelte";

afterEach(async () => {
  cleanup();
  await pointerAway();
});

function get(name: string): HTMLElement {
  const element = document.querySelector<HTMLElement>(`[data-test="${name}"]`);
  if (!element) throw new Error(`Nothing named ${name}`);
  return element;
}

function token(element: Element, name: string): string {
  return getComputedStyle(element).getPropertyValue(name).trim();
}

describe("A layer written inside a box that clips, is transformed and contains its paint", () => {
  it.for(["dialog", "popover"])("is seen whole, where it belongs: a %s", async (kind) => {
    await render(Page);
    await userEvent.click(get(`${kind}-trigger`));
    const content = get(`${kind}-content`);
    await expect.poll(() => content.getBoundingClientRect().height).toBeGreaterThan(0);
    const box = get("box").getBoundingClientRect();
    const rect = content.getBoundingClientRect();
    expect(rect.bottom).toBeGreaterThan(box.bottom);
    const middle = [rect.left + rect.width / 2, rect.top + rect.height / 2] as const;
    expect(document.elementFromPoint(...middle)).toBe(content);

    // The viewport places it, not the transformed box: a dialog in the middle, a popover
    // under its trigger.
    const trigger = get(`${kind}-trigger`).getBoundingClientRect();
    const off =
      kind === "dialog" ? middle[0] - window.innerWidth / 2 : rect.top - trigger.bottom - 20;
    expect(Math.abs(off)).toBeLessThan(kind === "dialog" ? 2 : 20);
  });

  it.for(["dialog", "popover"])("takes theme and density from there: a %s", async (kind) => {
    await render(Page);
    await userEvent.click(get(`${kind}-trigger`));
    const surface = get(`${kind}-content`).closest("[popover]") ?? document.body;
    const values = ["--ui-sunken", "--ui-control-height"].map((name) => [
      token(surface, name) === token(get("box"), name),
      token(surface, name) === token(document.documentElement, name),
    ]);
    expect(values).toEqual([
      [true, false],
      [true, false],
    ]);
  });
});
