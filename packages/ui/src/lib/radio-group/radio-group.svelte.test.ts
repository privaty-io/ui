import Plus from "@lucide/svelte/icons/plus";
import { afterEach, describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import { byId, nameOf, part, parts, pointerAway, px } from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import Bound from "./radio-group-bound.fixture.svelte";
import {
  checkedOf,
  type Entry,
  exports,
  type GroupProps,
  radioGroups,
  radioOf,
  radiosOf,
  shown,
} from "./radio-group.fixture.js";

type Change = NonNullable<GroupProps["onvaluechange"]>;

const mixed: Entry[] = [
  "Plain",
  { value: "ham", label: "Ham", description: "Smoked", icon: Plus },
  { label: "Greens", options: ["Rocket", { value: "basil", label: "Basil", disabled: true }] },
];

afterEach(async () => {
  vi.restoreAllMocks();
  await pointerAway();
});

function tops(root: HTMLElement): number[] {
  return parts(root, "radio-group.item").map((item) => item.getBoundingClientRect().top);
}

function markOf(root: HTMLElement, index: number): HTMLElement {
  return parts(root, "radio-group.radio")[index];
}

function dot(root: HTMLElement, index: number): string {
  return getComputedStyle(parts(root, "radio-group.indicator")[index]).opacity;
}

describe("RadioGroup", () => {
  it("is a radio group named by its label, with a native radio for each option", async () => {
    const [root] = await radioGroups([{ id: "size", description: "One of them", value: "Medium" }]);
    const radios = radiosOf(root);
    expect(root.getAttribute("role")).toBe("radiogroup");
    expect(root.id).toBe("size");
    expect(root.getAttribute("aria-labelledby")).toBe(part(root, "field.label").id);
    expect(root.getAttribute("aria-describedby")).toBe("size-description");
    expect(radios.map((radio) => radio.type)).toEqual(["radio", "radio", "radio"]);
    expect(radios.map((radio) => radio.id)).toEqual(["size-0", "size-1", "size-2"]);
    expect(radios.map((input) => nameOf(input))).toEqual(["Small", "Medium", "Large"]);
    expect(checkedOf(root)).toEqual([false, true, false]);
    expect(root.dataset.filled).toBe("");
  });

  it("gives every radio a name of its own that no form owns, and tells each its place", async () => {
    const [root, other] = await radioGroups([{ name: "size", options: mixed }, { name: "size" }]);
    const radios = radiosOf(root);
    const names = [...radios, ...radiosOf(other)].map((radio) => radio.name);
    expect(new Set(names).size).toBe(7);
    expect(names.some((name) => name === "" || name === "size")).toBe(false);
    expect(radios.map((radio) => radio.getAttribute("form"))).toEqual(["", "", "", ""]);
    expect(radios.map((radio) => radio.getAttribute("aria-posinset"))).toEqual([
      "1",
      "2",
      "3",
      "4",
    ]);
    expect(new Set(radios.map((radio) => radio.getAttribute("aria-setsize")))).toEqual(
      new Set(["4"]),
    );
  });

  it("takes options with a description and an icon, and groups of options", async () => {
    const [root] = await radioGroups([{ options: mixed }]);
    const ham = radioOf(root, "Ham");
    const group = part(root, "radio-group.group");
    expect(byId(ham.getAttribute("aria-describedby"))?.textContent).toBe("Smoked");
    expect(
      ham
        .closest('[data-ui="radio-group.item"]')
        ?.querySelector('[data-ui="radio-group.item-icon"]'),
    ).toBeInstanceOf(SVGElement);
    expect(group.getAttribute("role")).toBe("group");
    expect(nameOf(group)).toBe("Greens");
    expect(radiosOf(group).map((input) => nameOf(input))).toEqual(["Rocket", "Basil"]);
  });
});

describe("RadioGroup and its value", () => {
  it("has nothing chosen for null, undefined and a value with no option, and keeps the value", async () => {
    const [none, unset, unknown] = await radioGroups([
      { value: null },
      {},
      { value: "Huge", name: "size" },
    ]);
    expect([none, unset, unknown].map((root) => checkedOf(root))).toEqual([
      [false, false, false],
      [false, false, false],
      [false, false, false],
    ]);
    expect(none.dataset.filled).toBeUndefined();
    expect(unknown.querySelector<HTMLInputElement>('input[type="hidden"]')?.value).toBe("Huge");
  });

  it("chooses with a press on the radio or on its text, and the others give way", async () => {
    const screen = await render(Bound);
    const root = part(screen.container, "radio-group");
    await userEvent.click(radioOf(root, "Medium"));
    expect(checkedOf(root)).toEqual([false, true, false]);
    expect(shown(screen.container)).toBe('"Medium"');
    await userEvent.click(part(parts(root, "radio-group.item")[2], "radio-group.item-label"));
    expect(checkedOf(root)).toEqual([false, false, true]);
    expect(shown(screen.container)).toBe('"Large"');
  });

  it("reports the option once, as change and as commit, and nothing for the one already chosen", async () => {
    const onvaluechange = vi.fn<Change>();
    const onvaluecommit = vi.fn<Change>();
    const [root] = await radioGroups([{ value: "Small", onvaluechange, onvaluecommit }]);
    await userEvent.click(radioOf(root, "Large"));
    const detail = { option: { value: "Large", label: "Large" } };
    expect(onvaluechange).toHaveBeenCalledExactlyOnceWith("Large", detail);
    expect(onvaluecommit).toHaveBeenCalledExactlyOnceWith("Large", detail);
    await userEvent.click(radioOf(root, "Large"));
    expect(onvaluechange).toHaveBeenCalledTimes(1);
    expect(checkedOf(root)).toEqual([false, false, true]);
  });
});

describe("RadioGroup that takes no press", () => {
  it("disables every radio natively when the group is disabled", async () => {
    const [root] = await radioGroups([{ disabled: true, value: "Small" }]);
    expect(radiosOf(root).map((radio) => radio.disabled)).toEqual([true, true, true]);
    expect(checkedOf(root)).toEqual([true, false, false]);
  });

  it("does not choose a disabled option, which can still be the value", async () => {
    const onvaluechange = vi.fn<Change>();
    const options = ["Small", { value: "Medium", label: "Medium", disabled: true }, "Large"];
    const [root, held] = await radioGroups([
      { options, onvaluechange },
      { options, value: "Medium" },
    ]);
    const medium = radioOf(root, "Medium");
    expect(medium.getAttribute("aria-disabled")).toBe("true");
    expect(medium.disabled).toBe(false);
    // Forced: the browser driver would otherwise wait for the radio to stop being disabled.
    await userEvent.click(medium, { force: true });
    expect(checkedOf(root)).toEqual([false, false, false]);
    expect(onvaluechange).not.toHaveBeenCalled();
    expect(checkedOf(held)).toEqual([false, true, false]);
  });

  it("does not choose in a read-only group, which says so and can be focused", async () => {
    const onvaluechange = vi.fn<Change>();
    const [root] = await radioGroups([{ readonly: true, value: "Small", onvaluechange }]);
    await userEvent.click(radioOf(root, "Large"));
    expect(document.activeElement).toBe(radioOf(root, "Large"));
    expect(checkedOf(root)).toEqual([true, false, false]);
    expect(root.getAttribute("aria-readonly")).toBe("true");
    expect(onvaluechange).not.toHaveBeenCalled();
  });
});

describe("RadioGroup that is required or invalid", () => {
  it("says so on the group, and gives the error to every radio", async () => {
    const [root] = await radioGroups([{ id: "g", required: true, error: "Choose one" }]);
    expect(root.getAttribute("aria-required")).toBe("true");
    expect(root.getAttribute("aria-invalid")).toBe("true");
    expect(root.querySelector('[data-ui="field.required-text"]')).toBeNull();
    expect(parts(root, "field.error").map((error) => error.textContent.trim())).toEqual([
      "Choose one",
    ]);
    expect(radiosOf(root).map((radio) => radio.getAttribute("aria-describedby"))).toEqual([
      "g-error",
      "g-error",
      "g-error",
    ]);
    expect(radiosOf(root).some((radio) => radio.required)).toBe(false);
  });
});

describe("RadioGroup and its layout", () => {
  it("stands its options in a column, or in a row, and takes its defaults from the config", async () => {
    const [column, row] = await radioGroups([{}, { orientation: "horizontal" }]);
    expect(new Set(tops(column)).size).toBe(3);
    expect(new Set(tops(row)).size).toBe(1);
    const configured = await radioGroups([{}], {
      config: { defaults: { RadioGroup: { orientation: "horizontal", size: "lg" } } },
    });
    expect(configured.at(-1)?.dataset.orientation).toBe("horizontal");
    expect(configured.at(-1)?.dataset.size).toBe("lg");
  });

  it("draws a round radio with a dot for the chosen option, larger for a larger size", async () => {
    const [small, large] = await radioGroups([
      { size: "sm", value: "Small" },
      { size: "lg", value: "Small" },
    ]);
    expect(markOf(small, 0).getBoundingClientRect().width).toBeLessThan(
      markOf(large, 0).getBoundingClientRect().width,
    );
    expect(px(getComputedStyle(markOf(large, 0)).borderTopLeftRadius)).toBeGreaterThan(100);
    expect([dot(large, 0), dot(large, 1)]).toEqual(["1", "0"]);
    expect(getComputedStyle(markOf(large, 0)).backgroundColor).not.toBe(
      getComputedStyle(markOf(large, 1)).backgroundColor,
    );
  });

  it("keeps the chosen radio and its dot apart from the page in forced colors", async () => {
    const [root] = await radioGroups([{ value: "Small" }]);
    expect(part(root, "radio-group.radio").className).toContain("]:bg-[Highlight]");
    expect(part(root, "radio-group.indicator").className).toContain(
      "forced-colors:bg-[HighlightText]",
    );
    expect(part(root, "radio-group.item").className).toContain("pointer-coarse:min-h-ui-hit");
  });
});

describe("RadioGroup and the page that holds its value", () => {
  it("follows a value that is set from outside, to nothing too, without reporting a change", async () => {
    const onvaluechange = vi.fn<Change>();
    const screen = await render(Bound, { initial: "Small", group: { onvaluechange } });
    const root = part(screen.container, "radio-group");
    exports(screen).set("Large");
    await expect.poll(() => checkedOf(root)).toEqual([false, false, true]);
    exports(screen).set(null);
    await expect.poll(() => checkedOf(root)).toEqual([false, false, false]);
    expect(onvaluechange).not.toHaveBeenCalled();
  });

  it("shows what the page holds when the page does not take the write", async () => {
    const screen = await render(Bound, { refuse: true, initial: "Small" });
    const root = part(screen.container, "radio-group");
    await userEvent.click(radioOf(root, "Large"));
    expect(checkedOf(root)).toEqual([true, false, false]);
    expect(shown(screen.container)).toBe('"Small"');
  });
});
