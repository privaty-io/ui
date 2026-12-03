import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { countFromVisual, fakeViewport, type FakeViewport } from "../layers/keyboard.fixture.js";
import Page from "./anchor-to.fixture.svelte";

function find(name: string): HTMLElement {
  const element = document.querySelector<HTMLElement>(`[data-test="${name}"]`);
  if (!element) throw new Error(`Nothing with data-test="${name}"`);
  return element;
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

// An on-screen keyboard has left 400 pixels and the browser has panned 120 down: what can be
// seen is 120 to 520 of the layout viewport. Browsers differ in where they count places from.
describe.for(["layout", "visual"] as const)(
  "anchorTo in a panned visual viewport, places counted from the %s viewport",
  (counted) => {
    let view: FakeViewport;
    beforeEach(() => {
      view = fakeViewport();
      view.resize(400, 120);
      if (counted === "visual") countFromVisual(view);
    });

    it("stands by its anchor", async () => {
      await render(Page, { at: { left: 100, top: 200 }, options: { offset: 6 } });
      const anchor = find("anchor").getBoundingClientRect();
      const floating = find("floating").getBoundingClientRect();
      expect(find("floating").dataset.placement).toBe("bottom");
      expect(floating.top - anchor.bottom).toBe(6);
      expect(find("floating").style.top).toBe("236px");
    });

    it("flips at the end of what can be seen, not of the layout viewport", async () => {
      await render(Page, { at: { left: 100, top: 470 }, options: { offset: 6 } });
      const anchor = find("anchor").getBoundingClientRect();
      const floating = find("floating").getBoundingClientRect();
      expect(find("floating").dataset.placement).toBe("top");
      expect(anchor.top - floating.bottom).toBe(6);
    });
  },
);
