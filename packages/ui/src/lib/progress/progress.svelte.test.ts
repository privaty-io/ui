import { afterEach, describe, expect, it, vi } from "vitest";
import { part, silence, stage, type Surroundings } from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import Progress from "./progress.svelte";
import type { ProgressProps } from "./types.js";

async function progress(
  props: ProgressProps = {},
  surroundings: Surroundings = {},
): Promise<HTMLElement> {
  const { container } = await stage(Progress, [{ label: "Importing suppliers", ...props }], {
    class: "w-60",
    ...surroundings,
  });
  return part(container, "progress");
}

function values(root: HTMLElement): (string | null)[] {
  const track = part(root, "progress.track");
  return ["aria-valuemin", "aria-valuemax", "aria-valuenow", "aria-valuetext"].map((name) =>
    track.getAttribute(name),
  );
}

function fill(root: HTMLElement): number {
  const track = part(root, "progress.track");
  return part(root, "progress.indicator").getBoundingClientRect().width / track.clientWidth;
}

function points(value: number): string {
  return `${value} pts`;
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Progress", () => {
  it("is a progressbar filled to its value, in the accent tone by default", async () => {
    const root = await progress({ value: 40 });
    const track = part(root, "progress.track");
    expect(track.getAttribute("role")).toBe("progressbar");
    expect(values(root)).toEqual(["0", "100", "40", "40%"]);
    expect(fill(root)).toBeCloseTo(0.4, 2);
    expect(root.dataset.variant).toBe("bar");
    expect(root.dataset.tone).toBe("accent");
    expect(root.dataset.size).toBe("md");
    expect(root.dataset.complete).toBeUndefined();
    expect(track.tabIndex).toBe(-1);
  });

  it("counts against max, and keeps the value inside the range", async () => {
    const part4of10 = await progress({ value: 4, max: 10 });
    expect(values(part4of10)).toEqual(["0", "10", "4", "40%"]);
    expect(fill(part4of10)).toBeCloseTo(0.4, 2);
    expect(values(await progress({ value: 150 }))).toEqual(["0", "100", "100", "100%"]);
    expect(values(await progress({ value: -5 }))).toEqual(["0", "100", "0", "0%"]);
  });

  it("says when it is complete", async () => {
    const root = await progress({ value: 10, max: 10 });
    expect(root.dataset.complete).toBe("");
    expect(fill(root)).toBeCloseTo(1, 2);
  });

  it("is a moving segment with no value while the length is unknown", async () => {
    for (const value of [undefined, null, Number.NaN, Number.POSITIVE_INFINITY]) {
      // oxlint-disable-next-line no-await-in-loop -- one render at a time, each replaces the last
      const root = await progress({ value, showValue: true });
      expect(values(root)).toEqual(["0", "100", null, null]);
      expect(root.querySelector('[data-ui="progress.value"]')).toBeNull();
      expect(getComputedStyle(part(root, "progress.indicator")).animationName).toBe(
        "ui-progress-slide",
      );
      expect(fill(root)).toBeCloseTo(0.4, 2);
    }
  });

  it("moves to a new value instead of jumping, and stands still otherwise", async () => {
    const indicator = getComputedStyle(part(await progress({ value: 40 }), "progress.indicator"));
    expect(indicator.transitionProperty).toContain("width");
    expect(indicator.animationName).toBe("none");
  });
});

describe("Progress label and value text", () => {
  it("is named by its label, shown or hidden", async () => {
    const screen = await stage(Progress, [
      { label: "Importing suppliers", value: 40 },
      { label: "Uploading", value: 10, labelPlacement: "hidden" },
    ]);
    await expect
      .element(screen.getByRole("progressbar", { name: "Importing suppliers" }))
      .toBeInTheDocument();
    await expect
      .element(screen.getByRole("progressbar", { name: "Uploading" }))
      .toBeInTheDocument();
    const labels = [...screen.container.querySelectorAll('[data-ui="progress.label"]')];
    expect(labels.map((label) => getComputedStyle(label).position)).toEqual(["static", "absolute"]);
  });

  it("shows its value as a percentage in the locale of config, when asked to", async () => {
    const hidden = await progress({ value: 40 });
    expect(hidden.querySelector('[data-ui="progress.value"]')).toBeNull();
    const english = await progress({ value: 40, showValue: true });
    expect(part(english, "progress.value").textContent).toBe("40%");
    const german = await progress({ value: 40, showValue: true }, { config: { locale: "de" } });
    const expected = new Intl.NumberFormat("de", { style: "percent" }).format(0.4);
    expect(expected).not.toBe("40%");
    expect(part(german, "progress.value").textContent).toBe(expected);
    expect(values(german)[3]).toBe(expected);
  });

  it("says the value in the page's own words, on screen and to assistive technology", async () => {
    const root = await progress({
      value: 4,
      max: 10,
      showValue: true,
      formatValue: (value, max) => `${value} of ${max} files`,
    });
    expect(part(root, "progress.value").textContent).toBe("4 of 10 files");
    expect(values(root)).toEqual(["0", "10", "4", "4 of 10 files"]);
  });

  it("warns in development about a missing name and an impossible max", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(silence);
    const root = await progress({ label: undefined, value: 5, max: 0 });
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("Progress: no name"));
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("max has to be greater than 0"));
    expect(values(root)).toEqual(["0", "100", "5", "5%"]);
  });
});

describe("Progress tones and sizes", () => {
  it("colors the fill by tone, on a track with a boundary", async () => {
    const tones = ["neutral", "accent", "info", "positive", "warning", "critical"] as const;
    const colors = new Set<string>();
    for (const tone of tones) {
      // oxlint-disable-next-line no-await-in-loop -- one render at a time, each replaces the last
      const root = await progress({ value: 50, tone });
      colors.add(getComputedStyle(part(root, "progress.indicator")).backgroundColor);
      expect(getComputedStyle(part(root, "progress.track")).borderTopWidth).toBe("1px");
    }
    // Neutral and accent are the same ink in the default theme.
    expect(colors.size).toBeGreaterThanOrEqual(5);
    expect(colors.has("rgba(0, 0, 0, 0)")).toBe(false);
  });

  it("has three thicknesses", async () => {
    const heights: number[] = [];
    for (const size of ["sm", "md", "lg"] as const) {
      // oxlint-disable-next-line no-await-in-loop -- one render at a time, each replaces the last
      const root = await progress({ value: 50, size });
      heights.push(part(root, "progress.track").getBoundingClientRect().height);
    }
    expect(heights).toEqual([4, 8, 12]);
  });
});

describe("Progress and what it is given", () => {
  it("passes other props to the track, which is its ref, and classes to the root", async () => {
    const { container, refs } = await stage(
      Progress,
      [
        {
          "aria-label": "Disk space",
          id: "disk",
          value: 70,
          showValue: true,
          class: "max-w-40",
          classes: { track: "mark-track", indicator: "mark-indicator", value: "mark-value" },
        },
      ],
      { bindRefs: true },
    );
    const root = part(container, "progress");
    const track = part(root, "progress.track");
    expect(track.id).toBe("disk");
    expect(track.getAttribute("aria-label")).toBe("Disk space");
    expect(refs()).toEqual([track]);
    expect(getComputedStyle(root).maxWidth).toBe("160px");
    expect(track.classList.contains("mark-track")).toBe(true);
    expect(part(root, "progress.indicator").classList.contains("mark-indicator")).toBe(true);
    expect(part(root, "progress.value").classList.contains("mark-value")).toBe(true);
  });

  it("keeps its role and its value whatever is spread onto it", async () => {
    const root = await progress({ value: 40, role: "img", "aria-valuenow": 99 });
    expect(part(root, "progress.track").getAttribute("role")).toBe("progressbar");
    expect(values(root)[2]).toBe("40");
  });

  it("takes default props from config", async () => {
    const root = await progress(
      { value: 40 },
      {
        config: {
          defaults: {
            Progress: { tone: "positive", size: "lg", showValue: true, formatValue: points },
          },
        },
      },
    );
    expect(root.dataset.tone).toBe("positive");
    expect(root.dataset.size).toBe("lg");
    expect(part(root, "progress.value").textContent).toBe("40 pts");
  });
});
