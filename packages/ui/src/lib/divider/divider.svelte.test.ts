import { afterEach, describe, expect, it, vi } from "vitest";
import { part, parts, silence, stage, type Surroundings, text } from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import Divider from "./divider.svelte";
import type { DividerProps } from "./types.js";

async function dividers(
  instances: DividerProps[],
  surroundings?: Surroundings,
): Promise<HTMLElement[]> {
  const { container } = await stage(Divider, instances, surroundings);
  return parts(container, "divider");
}

function middle(element: Element): number {
  const { left, right } = element.getBoundingClientRect();
  return (left + right) / 2;
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Divider", () => {
  it("is a full-width hairline that separates, with no margin of its own", async () => {
    const { container } = await stage(Divider, [{}], { class: "w-60" });
    const divider = part(container, "divider");
    const style = getComputedStyle(divider);
    expect(divider.getAttribute("role")).toBe("separator");
    expect(divider.hasAttribute("aria-orientation")).toBe(false);
    expect(divider.dataset.orientation).toBe("horizontal");
    expect(divider.getBoundingClientRect().width).toBe(240);
    expect(divider.getBoundingClientRect().height).toBe(1);
    expect(style.borderTopWidth).toBe("1px");
    expect(style.borderTopStyle).toBe("solid");
    expect(style.margin).toBe("0px");
  });

  it("stretches to the height of a row when vertical, and says so", async () => {
    const [divider] = await dividers([{ orientation: "vertical" }], { class: "flex h-10" });
    expect(divider?.getAttribute("aria-orientation")).toBe("vertical");
    expect(divider?.getBoundingClientRect().height).toBe(40);
    expect(divider?.getBoundingClientRect().width).toBe(1);
    expect(getComputedStyle(divider).borderLeftWidth).toBe("1px");
  });
});

describe("Divider with text", () => {
  it("holds its text in the middle of two segments, and is named by it", async () => {
    const screen = await stage(Divider, [{ children: text("Optional details") }], {
      class: "w-80",
    });
    const divider = part(screen.container, "divider");
    const label = part(divider, "divider.label");
    const lines = parts(divider, "divider.line");
    expect(divider.dataset.labelled).toBe("");
    expect(divider.getAttribute("aria-labelledby")).toBe(label.id);
    expect(lines).toHaveLength(2);
    expect(lines.map((line) => line.getAttribute("aria-hidden"))).toEqual(["true", "true"]);
    expect(Math.abs(middle(label) - middle(divider))).toBeLessThanOrEqual(1);
    expect(lines[0]?.getBoundingClientRect().width).toBeCloseTo(
      lines[1]?.getBoundingClientRect().width ?? 0,
      0,
    );
    // The lines are the segments now, and the root draws none of its own.
    expect(getComputedStyle(divider).borderTopWidth).toBe("0px");
    expect(getComputedStyle(lines[0]).borderTopWidth).toBe("1px");
    await expect
      .element(screen.getByRole("separator", { name: "Optional details" }))
      .toBeInTheDocument();
  });

  it("renders the line only when it is vertical with text, and says so in development", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(silence);
    const [divider] = await dividers([{ orientation: "vertical", children: text("Nope") }], {
      class: "flex h-10",
    });
    expect(divider?.textContent.trim()).toBe("");
    expect(divider.dataset.labelled).toBeUndefined();
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("a vertical divider cannot hold"));
  });
});

describe("Divider and its color", () => {
  it("can be hidden from assistive technology", async () => {
    const [divider] = await dividers([{ "aria-hidden": "true" }]);
    expect(divider?.getAttribute("aria-hidden")).toBe("true");
  });

  it("is a step past the hover wash, and takes another color from its token", async () => {
    const [plain, recolored, labelled] = await dividers([
      {},
      { style: "--ui-divider-color: rgb(1, 2, 3)" },
      { style: "--ui-divider-color: rgb(1, 2, 3)", children: text("Danger zone") },
    ]);
    const wash = document.createElement("div");
    wash.className = "bg-ui-hover";
    document.body.append(wash);
    const hover = getComputedStyle(wash).backgroundColor;
    wash.remove();
    expect(getComputedStyle(plain).borderTopColor).not.toBe(hover);
    expect(getComputedStyle(recolored).borderTopColor).toBe("rgb(1, 2, 3)");
    const [line] = parts(labelled, "divider.line");
    expect(getComputedStyle(line).borderTopColor).toBe("rgb(1, 2, 3)");
  });
});

describe("Divider and what it is given", () => {
  it("passes other props to its root, binds it as ref, and gives parts their classes", async () => {
    const { container, refs } = await stage(
      Divider,
      [
        {
          id: "split",
          class: "my-4",
          classes: { label: "mark-label", line: "mark-line" },
          children: text("Or"),
        },
      ],
      { bindRefs: true },
    );
    const divider = part(container, "divider");
    expect(divider.id).toBe("split");
    expect(refs()).toEqual([divider]);
    expect(getComputedStyle(divider).marginTop).toBe("16px");
    expect(part(divider, "divider.label").classList.contains("mark-label")).toBe(true);
    expect(part(divider, "divider.line").classList.contains("mark-line")).toBe(true);
  });

  it("takes its default orientation from config", async () => {
    const [divider] = await dividers([{}], {
      class: "flex h-10",
      config: { defaults: { Divider: { orientation: "vertical" } } },
    });
    expect(divider?.dataset.orientation).toBe("vertical");
  });
});
