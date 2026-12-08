import { afterEach, describe, expect, it } from "vitest";
import "../testing/tailwind.css";
import { scrollEdges, type ScrollStop } from "./edges.js";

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
function build(given?: ScrollStop): { area: HTMLElement; inner: HTMLElement } {
  const area = document.createElement("div");
  area.style.cssText = "height: 100px; overflow: auto";
  const child = document.createElement("div");
  const inner = document.createElement("div");
  inner.style.height = "40px";
  child.append(inner);
  area.append(child);
  document.body.append(area);
  const stop = scrollEdges("vertical", given)(area);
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

// A surface of a sibling package that scrolls and is a landmark already: the main area of a
// page. It is a tab stop while the keyboard could not scroll it otherwise, and nothing else
// about it changes.
describe("an area that is a tab stop while it has to be", () => {
  it("keeps the role and the name it has, where the stop is given no name", async () => {
    const { area, inner } = build({});
    area.setAttribute("role", "main");
    area.setAttribute("aria-labelledby", "heading");
    inner.style.height = "300px";
    await expect.poll(() => area.getAttribute("tabindex")).toBe("0");
    expect([area.getAttribute("role"), "scrollStop" in area.dataset]).toEqual(["main", true]);
    inner.style.height = "40px";
    await expect.poll(() => area.hasAttribute("tabindex")).toBe(false);
    expect([
      area.getAttribute("role"),
      area.getAttribute("aria-labelledby"),
      "scrollStop" in area.dataset,
    ]).toEqual(["main", "heading", false]);
  });

  it("is a group named by what the stop names, and neither once it is no stop", async () => {
    const { area, inner } = build({ labelledBy: "title" });
    inner.style.height = "300px";
    await expect.poll(() => area.getAttribute("tabindex")).toBe("0");
    expect([area.getAttribute("role"), area.getAttribute("aria-labelledby")]).toEqual([
      "group",
      "title",
    ]);
    inner.style.height = "40px";
    await expect.poll(() => area.hasAttribute("tabindex")).toBe(false);
    expect([area.hasAttribute("role"), area.hasAttribute("aria-labelledby")]).toEqual([
      false,
      false,
    ]);
  });
});
