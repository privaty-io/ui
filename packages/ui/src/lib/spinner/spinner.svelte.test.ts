import Plus from "@lucide/svelte/icons/plus";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import Button from "../button/button.svelte";
import {
  announced,
  announcerReady,
  clearAnnouncements,
  part,
  parts,
  stage,
  type Surroundings,
  text,
  wait,
} from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import Spinner from "./spinner.svelte";
import type { SpinnerProps } from "./types.js";

async function spinners(
  instances: SpinnerProps[],
  surroundings?: Surroundings,
): Promise<HTMLElement[]> {
  const { container } = await stage(Spinner, instances, surroundings);
  return parts(container, "spinner");
}

function icon(spinner: HTMLElement): SVGElement {
  const found = spinner.querySelector("svg");
  if (!found) throw new Error("the spinner has no icon");
  return found;
}

beforeAll(announcerReady);

beforeEach(() => {
  clearAnnouncements();
});

describe("Spinner", () => {
  it("is a turning icon with its label as hidden text, and no live region of its own", async () => {
    const [spinner] = await spinners([{}]);
    const label = part(spinner, "spinner.label");
    expect(spinner.tagName).toBe("SPAN");
    expect(getComputedStyle(icon(spinner)).animationName).toBe("ui-spin");
    expect(icon(spinner).getAttribute("aria-hidden")).toBe("true");
    expect(label.textContent).toBe("Loading");
    expect(getComputedStyle(label).position).toBe("absolute");
    expect(spinner.hasAttribute("role")).toBe(false);
    expect(spinner.hasAttribute("aria-live")).toBe(false);
  });

  it("is announced once when it appears", async () => {
    await spinners([{}]);
    await expect.poll(() => announced()).toEqual(["Loading"]);
    await wait(60);
    expect(announced()).toEqual(["Loading"]);
  });

  it("says what it is given, or the word from config", async () => {
    const [own, fromConfig] = await spinners([{ label: "Saving the order" }, {}], {
      config: { labels: { spinner: { label: "Indlæser" } } },
    });
    expect(part(own, "spinner.label").textContent).toBe("Saving the order");
    expect(part(fromConfig, "spinner.label").textContent).toBe("Indlæser");
    await expect.poll(() => announced()).toEqual(["Saving the order", "Indlæser"]);
  });

  it("has no label and says nothing when it is hidden from assistive technology", async () => {
    const [spinner] = await spinners([{ "aria-hidden": "true" }]);
    expect(spinner.querySelector('[data-ui="spinner.label"]')).toBeNull();
    expect(spinner.getAttribute("aria-hidden")).toBe("true");
    await wait(60);
    expect(announced()).toEqual([]);
  });

  it("pulses in place of turning when motion is reduced", async () => {
    const [spinner] = await spinners([{}]);
    expect(
      icon(spinner).classList.contains("motion-reduce:animate-[ui-pulse_2s_ease-in-out_infinite]"),
    ).toBe(true);
  });
});

describe("Spinner size and color", () => {
  it("takes its size from density, or from its own size", async () => {
    const [comfortable] = await spinners([{}]);
    expect(icon(comfortable).getBoundingClientRect().width).toBe(16);
    const sized = await spinners([{}, { size: "sm" }, { size: "md" }, { size: "lg" }], {
      density: "compact",
    });
    expect(sized.map((spinner) => icon(spinner).getBoundingClientRect().width)).toEqual([
      14, 14, 16, 20,
    ]);
    expect(sized.map((spinner) => spinner.dataset.size)).toEqual([undefined, "sm", "md", "lg"]);
  });

  it("is drawn in the current text color", async () => {
    const [spinner] = await spinners([{ style: "color: rgb(1, 2, 3)" }]);
    expect(getComputedStyle(icon(spinner)).stroke).toBe("rgb(1, 2, 3)");
  });
});

describe("Spinner and what it is given", () => {
  it("draws the icon config has for it, here and in a loading button", async () => {
    const config = { icons: { spinner: Plus } };
    const [spinner] = await spinners([{ "aria-hidden": "true" }], { config });
    expect(icon(spinner).classList.contains("lucide-plus")).toBe(true);
    const { container } = await stage(Button, [{ children: text("Save"), loading: true }], {
      config,
    });
    expect(part(container, "button.spinner").querySelector(".lucide-plus")).not.toBeNull();
  });

  it("passes other props to its root, binds it as ref, and gives parts their classes", async () => {
    const { container, refs } = await stage(
      Spinner,
      [
        {
          id: "busy",
          class: "text-ui-critical",
          classes: { icon: "mark-icon", label: "mark-label" },
        },
      ],
      { bindRefs: true },
    );
    const spinner = part(container, "spinner");
    expect(spinner.id).toBe("busy");
    expect(refs()).toEqual([spinner]);
    expect(icon(spinner).classList.contains("mark-icon")).toBe(true);
    expect(part(spinner, "spinner.label").classList.contains("mark-label")).toBe(true);
  });

  it("takes its default size from config", async () => {
    const [spinner] = await spinners([{}], { config: { defaults: { Spinner: { size: "lg" } } } });
    expect(spinner.dataset.size).toBe("lg");
    expect(icon(spinner).getBoundingClientRect().width).toBe(20);
  });
});
