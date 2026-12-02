import { afterEach, describe, expect, it } from "vitest";
import { switchTheme } from "./switch-theme.js";

const root = document.documentElement;

afterEach(() => {
  delete root.dataset.brand;
});

describe("switchTheme", () => {
  it("applies the change", async () => {
    switchTheme(() => {
      root.dataset.brand = "a";
    });
    await expect.poll(() => root.dataset.brand).toBe("a");
  });

  it("lands every change when switches follow each other at once", async () => {
    const rejections: unknown[] = [];
    const record = (event: PromiseRejectionEvent): void => {
      rejections.push(event.reason);
    };
    window.addEventListener("unhandledrejection", record);

    for (const brand of ["a", "b", "c", "d"]) {
      switchTheme(() => {
        root.dataset.brand = brand;
      });
    }

    await expect.poll(() => root.dataset.brand).toBe("d");
    // Give a skipped crossfade the time to report itself.
    await new Promise((resolve) => {
      setTimeout(resolve, 100);
    });
    window.removeEventListener("unhandledrejection", record);
    expect(rejections).toEqual([]);
  });

  it("turns element transitions off for the change and back on after it", async () => {
    const box = document.createElement("div");
    box.style.transition = "opacity 10s";
    document.body.append(box);
    let duringChange = "";

    switchTheme(() => {
      duringChange = getComputedStyle(box).transitionProperty;
    });

    await expect.poll(() => duringChange).toBe("none");
    await expect.poll(() => getComputedStyle(box).transitionProperty).toBe("opacity");
    box.remove();
  });
});
