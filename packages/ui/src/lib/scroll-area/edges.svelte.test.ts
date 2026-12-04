import { afterEach, describe, expect, it } from "vitest";
import "../testing/tailwind.css";
import { scrollEdges } from "./edges.js";

// What keeps the edges current, where a component is not needed to show it.

let undo: (() => void)[] = [];

afterEach(() => {
  for (const step of undo) step();
  undo = [];
});

function frames(): Promise<void> {
  return new Promise((resolve) => {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        resolve();
      });
    });
  });
}

// An area 100px tall, with one child that holds something further in.
function build(): { area: HTMLElement; inner: HTMLElement } {
  const area = document.createElement("div");
  area.style.cssText = "height: 100px; overflow: auto";
  const child = document.createElement("div");
  const inner = document.createElement("div");
  inner.style.height = "40px";
  child.append(inner);
  area.append(child);
  document.body.append(area);
  const stop = scrollEdges()(area);
  undo.push(() => {
    if (typeof stop === "function") stop();
    area.remove();
  });
  return { area, inner };
}

function loops(): string[] {
  const errors: string[] = [];
  const note = (event: ErrorEvent): void => {
    errors.push(event.message);
    event.preventDefault();
  };
  window.addEventListener("error", note);
  undo.push(() => {
    window.removeEventListener("error", note);
  });
  return errors;
}

describe("the edges of a scrolling element", () => {
  it("are not a loop to the browser when something inside is measured with a probe", async () => {
    const { area, inner } = build();
    await frames();
    const errors = loops();
    // As an anchored layer does for its gap, from the report of its own observer.
    const sizes = new ResizeObserver(() => {
      const probe = document.createElement("div");
      inner.append(probe);
      probe.remove();
    });
    sizes.observe(inner);
    undo.push(() => {
      sizes.disconnect();
    });
    await frames();
    inner.style.height = "60px";
    await frames();
    expect(errors).toEqual([]);
    expect("overflowBottom" in area.dataset).toBe(false);
  });

  it("follow a child that came later, and what becomes of its size", async () => {
    const { area } = build();
    const errors = loops();
    const late = document.createElement("div");
    late.style.height = "20px";
    area.append(late);
    await frames();
    expect("overflowBottom" in area.dataset).toBe(false);
    late.style.height = "200px";
    await expect.poll(() => "overflowBottom" in area.dataset).toBe(true);
    late.remove();
    await expect.poll(() => "overflowBottom" in area.dataset).toBe(false);
    expect(errors).toEqual([]);
  });
});
