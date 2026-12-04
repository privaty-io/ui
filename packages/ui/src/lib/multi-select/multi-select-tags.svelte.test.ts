import { afterEach, describe, expect, it } from "vitest";
import { cleanup } from "vitest-browser-svelte";
import Select from "../select/select.svelte";
import { part, parts, pointerAway, stage } from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import TextInput from "../text-input/text-input.svelte";
import { Field, type FieldProps, fruits, multiPage } from "./multi-select.fixture.js";

afterEach(async () => {
  cleanup();
  await pointerAway();
});

const heightOf = (element: Element): number => element.getBoundingClientRect().height;
const five = ["Apple", "Apricot", "Banana", "Blueberry", "Cherry"];

describe("MultiSelect, one line of tags", () => {
  it("shows them all where they fit, and no count", async () => {
    const page = await multiPage({ initial: five, width: "50rem" });
    await expect.poll(() => page.tags()).toEqual(five);
    expect(page.count()).toBeNull();
  });

  it("counts those that do not fit, and counts again when the box changes size", async () => {
    const page = await multiPage({ initial: five, width: "18rem" });
    await expect.poll(() => page.count()).not.toBeNull();
    const shown = page.tags();
    expect(shown.length).toBeGreaterThan(0);
    expect(shown).toEqual(five.slice(0, shown.length));
    expect(page.count()).toBe(`+${five.length - shown.length}`);
    await page.rerender({ initial: five, width: "50rem" });
    await expect.poll(() => page.count()).toBeNull();
    expect(page.tags()).toEqual(five);
  });

  it("keeps what is shown inside the box, with the count after it", async () => {
    const page = await multiPage({ initial: five, width: "18rem" });
    await expect.poll(() => page.count()).not.toBeNull();
    const row = part(page.container, "multi-select.tags").getBoundingClientRect();
    const count = part(page.container, "multi-select.overflow").getBoundingClientRect();
    const tags = [...page.container.querySelectorAll('[data-ui="tag"]:not([data-hidden])')];
    const last = tags.at(-1)?.getBoundingClientRect();
    expect(count.right).toBeLessThanOrEqual(row.right + 0.5);
    expect(count.left).toBeGreaterThanOrEqual(last?.right ?? Number.POSITIVE_INFINITY);
  });
});

describe("MultiSelect, the tags that are not shown", () => {
  it("takes what is not shown out of reach, and out of what is read", async () => {
    const page = await multiPage({ initial: five, width: "18rem" });
    await expect.poll(() => page.count()).not.toBeNull();
    const hidden = [
      ...page.container.querySelectorAll<HTMLElement>('[data-ui="tag"][data-hidden]'),
    ];
    expect(hidden.length).toBe(five.length - page.tags().length);
    expect(hidden.every((tag) => tag.inert)).toBe(true);
    expect(hidden.every((tag) => getComputedStyle(tag).visibility === "hidden")).toBe(true);
    expect(part(page.container, "multi-select.overflow").ariaHidden).toBe("true");
    // All of it is still what the trigger says.
    expect(page.trigger.textContent.trim()).toBe(five.join(", "));
  });

  it("always shows one tag, cut off where it is too wide", async () => {
    const long = "A choice with a very long label that does not fit";
    const page = await multiPage({
      initial: [long, "Apple"],
      width: "12rem",
      select: { options: [long, "Apple"] },
    });
    await expect.poll(() => page.count()).toBe("+1");
    expect(page.tags()).toEqual([long]);
    const label = part(page.container, "tag.label");
    expect(label.scrollWidth).toBeGreaterThan(label.clientWidth);
    const row = part(page.container, "multi-select.tags").getBoundingClientRect();
    expect(part(page.container, "tag").getBoundingClientRect().right).toBeLessThan(row.right);
  });

  it("draws no more tags than a box could show, and counts the rest", async () => {
    const options = Array.from({ length: 40 }, (_, index) => `Option ${index + 1}`);
    const page = await multiPage({ initial: options, width: "20rem", select: { options } });
    await expect.poll(() => page.count()).not.toBeNull();
    expect(page.container.querySelectorAll('[data-ui="tag"]')).toHaveLength(24);
    expect(page.count()).toBe(`+${40 - page.tags().length}`);
  });
});

describe.for(["comfortable", "compact"] as const)("MultiSelect, in %s density", (density) => {
  const sizes = ["sm", "md", "lg"] as const;

  it("is as tall as a select and a text input of its size, with no tag, one and many", async () => {
    const fields = sizes.flatMap((size): FieldProps[] => [
      { label: "Fruit", options: fruits, size },
      { label: "Fruit", options: fruits, size, value: ["Apple"] },
      { label: "Fruit", options: fruits, size, value: [...fruits] },
    ]);
    const multi = await stage(Field, fields, { density });
    const selects = await stage(
      Select as never,
      sizes.map((size) => ({ label: "Fruit", options: fruits, size })) as never,
      { density },
    );
    const inputs = await stage(
      TextInput,
      sizes.map((size) => ({ label: "Name", size })),
      { density },
    );
    const tall = parts(multi.container, "multi-select.control").map((box) => heightOf(box));
    const expected = parts(selects.container, "select.control").map((box) => heightOf(box));
    expect(expected).toEqual(
      parts(inputs.container, "text-input.control").map((box) => heightOf(box)),
    );
    expect(tall).toEqual(expected.flatMap((height) => [height, height, height]));
  });

  it("is as tall under a floating label with a tag as without one", async () => {
    const floating = { label: "Fruit", labelPlacement: "floating", options: fruits } as const;
    const { container } = await stage(Field, [floating, { ...floating, value: ["Apple"] }], {
      density,
    });
    const [empty, filled] = parts(container, "multi-select.control").map((box) => heightOf(box));
    expect(filled).toBe(empty);
    const roots = parts(container, "multi-select");
    expect("floated" in (roots[1]?.dataset ?? {})).toBe(true);
    expect("floated" in (roots[0]?.dataset ?? {})).toBe(false);
  });
});
