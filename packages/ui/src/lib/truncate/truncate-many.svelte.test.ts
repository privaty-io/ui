import { afterEach, describe, expect, it } from "vitest";
import { cleanup } from "vitest-browser-svelte";
import "../testing/tailwind.css";
import { truncatePage } from "./truncate.fixture.js";

afterEach(() => {
  cleanup();
});

describe("a page full of Truncate", () => {
  it("measures 500 of them with one observer, and follows a resize", async () => {
    const Real = window.ResizeObserver;
    let made = 0;
    window.ResizeObserver = class extends Real {
      constructor(callback: ResizeObserverCallback) {
        super(callback);
        made += 1;
      }
    };
    const page = await truncatePage({ count: 500, truncate: { tooltip: false } });
    window.ResizeObserver = Real;
    const clippedOnes = (): number =>
      page.roots().filter((root) => "clipped" in root.dataset).length;
    expect(page.roots()).toHaveLength(500);
    await expect.poll(clippedOnes).toBe(500);
    expect(made).toBe(1);

    const started = performance.now();
    await page.rerender({ count: 500, truncate: { tooltip: false }, width: "900px" });
    await expect.poll(clippedOnes).toBe(0);
    expect(performance.now() - started).toBeLessThan(1000);
  });
});
