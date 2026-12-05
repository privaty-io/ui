import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { switchTheme } from "./switch-theme.js";

const root = document.documentElement;

// The crossfades a test has started, and whether one of them was started over another.
let crossfades: ViewTransition[] = [];
let overlapped = false;

function crossfadesOver(): Promise<unknown> {
  return Promise.allSettled(crossfades.map((crossfade) => crossfade.finished));
}

beforeEach(() => {
  crossfades = [];
  overlapped = false;
  if (typeof document.startViewTransition !== "function") return;
  const original = document.startViewTransition.bind(document);
  let running = 0;
  vi.spyOn(document, "startViewTransition").mockImplementation((update) => {
    if (running > 0) overlapped = true;
    running += 1;
    const crossfade = original(update);
    crossfades.push(crossfade);
    const done = (): void => {
      running -= 1;
    };
    void crossfade.finished.then(done, done);
    return crossfade;
  });
});

afterEach(async () => {
  // switchTheme runs one crossfade at a time, and a switch made during one takes another path
  // than a switch that starts one. A test that left its crossfade running would decide which of
  // the two the next test gets.
  await crossfadesOver();
  vi.restoreAllMocks();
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

describe("switchTheme under a content security policy", () => {
  it("adds no style element, which a policy without inline styles refuses", async () => {
    const sheets = document.adoptedStyleSheets.length;
    const elements = document.querySelectorAll("style").length;
    let during = { elements: -1, sheets: -1 };

    switchTheme(() => {
      during = {
        elements: document.querySelectorAll("style").length,
        sheets: document.adoptedStyleSheets.length,
      };
    });

    await expect.poll(() => during).toEqual({ elements, sheets: sheets + 1 });
    await expect.poll(() => document.adoptedStyleSheets.length).toBe(sheets);
  });
});

function failing(): void {
  throw new Error("a restyle that fails");
}

describe("switchTheme and the crossfade", () => {
  it("never starts a crossfade over a running one, and lands every switch in order", async () => {
    const landed: string[] = [];
    const change = (brand: string) => (): void => {
      landed.push(brand);
      root.dataset.brand = brand;
    };

    // Before the snapshot is taken, while the page crossfades, and after it.
    for (const brand of ["a", "b", "c"]) switchTheme(change(brand));
    await expect.poll(() => landed).toEqual(["a", "b", "c"]);
    for (const brand of ["d", "e"]) switchTheme(change(brand));
    await expect.poll(() => landed).toEqual(["a", "b", "c", "d", "e"]);
    await crossfadesOver();
    switchTheme(change("f"));

    await expect.poll(() => landed).toEqual(["a", "b", "c", "d", "e", "f"]);
    expect(root.dataset.brand).toBe("f");
    // A browser asked to drop one crossfade for the next, again and again, can stop answering.
    expect(overlapped).toBe(false);
  });

  it("lands the switches that wait with one that throws", async () => {
    const landed: string[] = [];
    const change = (name: string) => (): void => {
      landed.push(name);
    };

    switchTheme(change("before"));
    // Where there is no crossfade to wait for, the change runs at once and throws to its caller.
    try {
      switchTheme(failing);
    } catch {
      landed.push("thrown to the caller");
    }
    switchTheme(change("after"));

    await expect
      .poll(() => landed.filter((entry) => entry !== "thrown to the caller"))
      .toEqual(["before", "after"]);
  });
});
