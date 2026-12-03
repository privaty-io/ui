import type { ComponentProps } from "svelte";
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render } from "vitest-browser-svelte";
import { userEvent } from "vitest/browser";
import { pointerAway } from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import type { Placement } from "../types.js";
import Page from "./tooltip-placement.fixture.svelte";

afterEach(async () => {
  cleanup();
  window.scrollTo(0, 0);
  await pointerAway();
});

const sides = ["top", "bottom", "left", "right"] as const;
const placements: Placement[] = sides.flatMap((side) => [
  side,
  `${side}-start` as const,
  `${side}-end` as const,
]);

interface Shown {
  bubble: DOMRect;
  trigger: DOMRect;
  placement: string | undefined;
}

function bubble(): HTMLElement | null {
  return document.querySelector<HTMLElement>('[data-ui="tooltip"]:popover-open');
}

async function shown(props: ComponentProps<typeof Page>, by = "pointer"): Promise<Shown> {
  await render(Page, props);
  const trigger = document.querySelector<HTMLElement>('[data-test="trigger"]') ?? document.body;
  if (by === "pointer") await userEvent.hover(trigger);
  else await userEvent.keyboard("{Tab}");
  await expect.poll(() => bubble()?.dataset.placement).toBeDefined();
  return {
    bubble: bubble()?.getBoundingClientRect() ?? new DOMRect(),
    trigger: trigger.getBoundingClientRect(),
    placement: bubble()?.dataset.placement,
  };
}

// The bubble is put on a whole pixel, and its own size need not be one.
function near(distance: number): number {
  return Math.abs(distance) < 1 ? 0 : distance;
}

// How far the bubble is from where its placement puts it: off its side, and off its alignment.
function off({ bubble: box, trigger }: Shown, placement: Placement): number[] {
  const [side, align = "center"] = placement.split("-");
  const upright = side === "top" || side === "bottom";
  const gaps = {
    top: trigger.top - box.bottom,
    bottom: box.top - trigger.bottom,
    left: trigger.left - box.right,
    right: box.left - trigger.right,
  };
  const [from, to, start, end] = upright
    ? [box.left, box.right, trigger.left, trigger.right]
    : [box.top, box.bottom, trigger.top, trigger.bottom];
  const aligned = { start: from - start, end: to - end, center: (from + to - start - end) / 2 };
  return [near(gaps[side as (typeof sides)[number]] - 4), near(aligned[align as "start"])];
}

describe("Tooltip, where it stands", () => {
  it.for(placements)("stands at %s of its trigger when there is room", async (placement) => {
    const page = await shown({ placement });
    expect(page.placement).toBe(placement);
    expect(off(page, placement)).toEqual([0, 0]);
  });

  it.for([
    ["top", "bottom"],
    ["left", "right"],
    ["top-end", "bottom-end"],
  ] as const)("turns from %s to %s where the page ends", async ([placement, flipped]) => {
    const page = await shown({ placement, cornered: true });
    expect(page.placement).toBe(flipped);
    expect(off(page, flipped)[0]).toBe(0);
  });

  it("moves along its trigger to stay in the viewport", async () => {
    const content = "A hint that is wider than the button it belongs to";
    const page = await shown({ placement: "bottom", cornered: true, content });
    expect(page.placement).toBe("bottom");
    expect(page.bubble.left).toBe(8);
    expect(page.bubble.width).toBeGreaterThan(page.trigger.width);
  });

  it("follows its trigger when the page scrolls", async () => {
    // Shown by focus: a pointer would be left behind by the page, and the hint with it.
    const page = await shown({ tall: true }, "keyboard");
    window.scrollTo(0, 120);
    await expect.poll(() => bubble()?.getBoundingClientRect().top).toBe(page.bubble.top - 120);
    expect(bubble()?.getBoundingClientRect().left).toBe(page.bubble.left);
  });
});
