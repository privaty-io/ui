import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render } from "vitest-browser-svelte";
import { userEvent } from "vitest/browser";
import { pointerAway } from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import Sizes from "./sizes.fixture.svelte";

// Every control that is a box is as tall as the control height of its size, and without a size
// as tall as its region's density says. A row of them lines up for it, whatever is in the row.

afterEach(async () => {
  cleanup();
  await pointerAway();
});

// The element that is the box: the button itself, or the control of a field.
const boxes = [
  "button",
  "icon-button",
  "toggle-button",
  "text-input.control",
  "password-input.control",
  "search-input.control",
  "number-input.control",
  "select.control",
  "multi-select.control",
  "combobox.control",
  "tags-input.control",
  "date-input.control",
  "time-input.control",
  "date-picker.control",
  "date-range-picker.control",
  "month-picker.control",
  "week-picker.control",
  "time-picker.control",
  "segmented-control.control",
  "pagination.item",
];

const cases: [string, "sm" | "md" | "lg"][] = [
  ["comfortable", "md"],
  ["compact", "sm"],
  ["back", "md"],
  ["comfortable-sm", "sm"],
  ["compact-sm", "sm"],
  ["comfortable-md", "md"],
  ["compact-md", "md"],
  ["comfortable-lg", "lg"],
  ["compact-lg", "lg"],
];

function token(size: string): number | undefined {
  return document.querySelector<HTMLElement>(`[data-probe="${size}"]`)?.getBoundingClientRect()
    .height;
}

function heights(region: string): Record<string, number | undefined> {
  // The first of its kind that is this region's own: a region inside it has its own.
  const root = document.querySelector<HTMLElement>(`[data-case="${region}"]`);
  return Object.fromEntries(
    boxes.map((name) => {
      const found = [...(root?.querySelectorAll<HTMLElement>(`[data-ui="${name}"]`) ?? [])].find(
        (element) => element.closest("[data-case]") === root,
      );
      return [name, found?.getBoundingClientRect().height];
    }),
  );
}

/** Opens the list of a region, and gives the height of its first row. */
async function rowIn(region: string): Promise<number | undefined> {
  const root = document.querySelector<HTMLElement>(`[data-rows="${region}"]`);
  const first = (): HTMLElement | null =>
    root?.querySelector<HTMLElement>('[role="option"]') ?? null;
  await userEvent.click(root?.querySelector('[data-ui="select.trigger"]') ?? document.body);
  await expect.poll(first).not.toBeNull();
  const height = first()?.getBoundingClientRect().height;
  await userEvent.keyboard("{Escape}");
  await expect.poll(first).toBeNull();
  return height;
}

describe("the height of a control", () => {
  it("is the control height of its size, and of its density without one", async () => {
    await render(Sizes);
    // Three heights that differ, or the comparison below says nothing.
    const [small = 0, medium = 0, large = 0] = [token("sm"), token("md"), token("lg")];
    expect(small).toBeGreaterThan(0);
    expect([small < medium, medium < large]).toEqual([true, true]);
    const measured = Object.fromEntries(cases.map(([region]) => [region, heights(region)]));
    const expected = Object.fromEntries(
      cases.map(([region, size]) => [
        region,
        Object.fromEntries(boxes.map((name) => [name, token(size)])),
      ]),
    );
    expect(measured).toEqual(expected);
  });

  it("goes for the rows of a list as well: the item height of the size or the density", async () => {
    await render(Sizes);
    const comfortable = await rowIn("comfortable");
    const compact = await rowIn("compact");
    const large = await rowIn("compact-lg");
    expect([comfortable, compact, large]).toEqual([
      token("row-md"),
      token("row-sm"),
      token("row-lg"),
    ]);
    expect(new Set([token("row-sm"), token("row-md"), token("row-lg")]).size).toBe(3);
  });
});
