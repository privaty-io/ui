import Plus from "@lucide/svelte/icons/plus";
import type { Component } from "svelte";
import { afterEach, describe, expect, it } from "vitest";
import { cleanup } from "vitest-browser-svelte";
import { userEvent } from "vitest/browser";
import Button from "../button/button.svelte";
import { part, parts, pointerAway, stage, text } from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import TextInput from "../text-input/text-input.svelte";
import { Field, type FieldProps, fruits, selectPage } from "./select.fixture.js";

afterEach(async () => {
  cleanup();
  await pointerAway();
});

const sizes = ["sm", "md", "lg"] as const;
const heightOf = (element: Element): number => element.getBoundingClientRect().height;

describe.for(["comfortable", "compact"] as const)("Select, in %s density", (density) => {
  it("is as tall as a text input and a button of its size", async () => {
    const selects = await stage(
      Field,
      sizes.map((size) => ({ label: "Fruit", options: fruits, size })),
      { density },
    );
    const inputs = await stage(
      TextInput,
      sizes.map((size) => ({ label: "Name", size })),
      { density },
    );
    const buttons = await stage(
      Button as Component<{ size: (typeof sizes)[number] }>,
      sizes.map((size) => ({ size, children: text("Go") })),
      { density },
    );
    const tall = parts(selects.container, "select.control").map((element) => heightOf(element));
    expect(tall).toEqual(
      parts(inputs.container, "text-input.control").map((element) => heightOf(element)),
    );
    expect(tall).toEqual(parts(buttons.container, "button").map((element) => heightOf(element)));
    expect(new Set(tall).size).toBe(3);
  });

  it("is as tall with a value, an icon and a clear button as without", async () => {
    const options = [{ value: "a", label: "Alpha", icon: Plus }];
    const base = { label: "Letter", options };
    const instances: FieldProps[] = [
      base,
      { ...base, value: "a" },
      { ...base, value: "a", labelPlacement: "floating" },
    ];
    const { container } = await stage(Field, instances, { density });
    const [empty, filled] = parts(container, "select.control").map((element) => heightOf(element));
    expect(filled).toBe(empty);
  });
});

describe("Select, how it is styled", () => {
  it("puts the consumer's classes on the root and on the parts", async () => {
    const page = await selectPage({
      initial: "Apple",
      select: {
        class: "x-root",
        classes: { trigger: "x-trigger", value: "x-value", popup: "x-popup", option: "x-option" },
      },
    });
    await page.open();
    expect(page.root.classList.contains("x-root")).toBe(true);
    expect(page.trigger.classList.contains("x-trigger")).toBe(true);
    expect(page.part("select.value")?.classList.contains("x-value")).toBe(true);
    expect(page.surface()?.classList.contains("x-popup")).toBe(true);
    expect(page.rows().every((row) => row.classList.contains("x-option"))).toBe(true);
  });

  it("shows the active row a key went to with a ring, and one under the pointer without", async () => {
    const page = await selectPage();
    await page.open();
    await userEvent.hover(page.row("Banana"));
    await expect.poll(() => page.active()).toBe("Banana");
    expect(getComputedStyle(page.row("Banana")).outlineStyle).toBe("none");
    await userEvent.keyboard("{ArrowDown}");
    const active = getComputedStyle(page.row("Blueberry"));
    expect(active.outlineStyle).not.toBe("none");
    expect(active.backgroundColor).not.toBe(getComputedStyle(page.row("Apple")).backgroundColor);
  });

  it("clips a label that is too long for the box, and keeps its buttons", async () => {
    const long = "A choice whose label is a good deal longer than the box it is shown in";
    const page = await selectPage({ initial: long, select: { options: [long] } });
    page.root.style.width = "160px";
    const box = part(page.container, "select.control").getBoundingClientRect();
    const value = part(page.container, "select.value").getBoundingClientRect();
    const clear = part(page.container, "select.clear").getBoundingClientRect();
    const chevron = part(page.container, "select.chevron").getBoundingClientRect();
    expect(box.width).toBeCloseTo(160, 0);
    expect(value.right).toBeLessThanOrEqual(clear.left + 0.5);
    expect(clear.right).toBeLessThanOrEqual(chevron.left + 0.5);
    expect(chevron.right).toBeLessThanOrEqual(box.right);
  });

  it("turns the pointer into a hand over the whole box, and not while read-only", async () => {
    const page = await selectPage();
    expect(getComputedStyle(page.trigger).cursor).toBe("pointer");
    await page.rerender({ select: { readonly: true } });
    expect(getComputedStyle(page.trigger).cursor).toBe("default");
  });
});
