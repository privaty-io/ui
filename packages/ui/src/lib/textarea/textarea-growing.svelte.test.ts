import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { bound, formOf } from "../field/hosts.fixture.js";
import { part, pointerAway } from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import { textInputs } from "../text-input/text-input.fixture.js";
import type { Size } from "../types.js";
import { growBy, growths, inputOf, textareas } from "./textarea.fixture.js";
import Textarea from "./textarea.svelte";

const sizes: (Size | undefined)[] = [undefined, "sm", "md", "lg"];
const narrow = { class: "grid w-80 gap-2" };

/** The height of the text area's box, and the height one more line adds to it. */
async function measures(): Promise<{ one: number; line: number }> {
  const [one, two] = await textareas([{ rows: 1 }, { rows: 2 }], narrow);
  return { one: height(one), line: height(two) - height(one) };
}

function height(root: ParentNode): number {
  return part(root, "textarea.control").offsetHeight;
}

afterEach(async () => {
  vi.restoreAllMocks();
  await pointerAway();
});

describe.for(growths)("Textarea growing by %s", (growth) => {
  beforeEach(() => {
    growBy(growth);
  });

  it("uses the way of growing the test asks for", async () => {
    const [root] = await textareas([{}]);
    const sizing = inputOf(root).style.getPropertyValue("field-sizing");
    expect(sizing).toBe(growth === "script" ? "fixed" : "");
  });

  it("is as tall as its rows when empty, grows with its text, and scrolls past maxRows", async () => {
    const { one, line } = await measures();
    const [root] = await textareas([{ rows: 2, maxRows: 4 }], narrow);
    const area = inputOf(root);
    expect(line).toBeGreaterThan(10);
    expect(height(root)).toBe(one + line);
    await userEvent.fill(area, "1\n2\n3");
    await expect.poll(() => height(root)).toBe(one + 2 * line);
    expect(area.scrollHeight).toBe(area.clientHeight);
    await userEvent.fill(area, "1\n2\n3\n4\n5\n6");
    await expect.poll(() => height(root)).toBe(one + 3 * line);
    expect(area.scrollHeight).toBeGreaterThan(area.clientHeight);
    await userEvent.fill(area, "1");
    await expect.poll(() => height(root)).toBe(one + line);
  });

  it("follows a value set through the prop", async () => {
    const { one, line } = await measures();
    const { container, set } = await bound(Textarea, { label: "Notes", rows: 1 });
    expect(height(container)).toBe(one);
    set("1\n2\n3");
    await expect.poll(() => height(container)).toBe(one + 2 * line);
    set("");
    await expect.poll(() => height(container)).toBe(one);
  });

  it("follows a change of its width", async () => {
    const { one } = await measures();
    const words = "a line of words that is long enough to wrap in a narrow box ".repeat(2);
    const [root] = await textareas([{ rows: 1, value: words }], narrow);
    const wide = height(root);
    expect(wide).toBeGreaterThan(one);
    root.style.width = "10rem";
    await expect.poll(() => height(root)).toBeGreaterThan(wide);
    root.style.width = "";
    await expect.poll(() => height(root)).toBe(wide);
  });
});

describe.for(growths)("Textarea growing by %s, on a page", (growth) => {
  beforeEach(() => {
    growBy(growth);
  });

  it.for(sizes)("is as tall as a text input with one row at size %s", async (size) => {
    const [root] = await textareas([{ rows: 1, size }]);
    const [text] = await textInputs([{ size }]);
    expect(height(root)).toBe(part(text, "text-input.control").offsetHeight);
  });

  it("does not scroll the page as it grows", async () => {
    const [root] = await textareas([{ rows: 1 }], {
      class: "grid w-80 pt-[150vh] pb-[150vh]",
    });
    const area = inputOf(root);
    area.scrollIntoView({ block: "center" });
    const scrolled = window.scrollY;
    const top = area.getBoundingClientRect().top;
    expect(scrolled).toBeGreaterThan(0);
    await userEvent.fill(area, "1\n2\n3\n4\n5");
    await expect.poll(() => height(root)).toBeGreaterThan(100);
    expect(window.scrollY).toBe(scrolled);
    expect(area.getBoundingClientRect().top).toBe(top);
    window.scrollTo(0, 0);
  });

  it("returns to its text and its height when its form is reset", async () => {
    const { one, line } = await measures();
    const form = await formOf(Textarea, [
      { name: "notes", rows: 1, value: "1\n2" },
      { name: "empty", rows: 1 },
    ]);
    await userEvent.fill(inputOf(form.container), "1\n2\n3\n4");
    await expect.poll(() => height(form.container)).toBe(one + 3 * line);
    await form.press("Submit");
    expect(form.onsend).toHaveBeenCalledWith([
      ["notes", "1\n2\n3\n4"],
      ["empty", ""],
    ]);
    await form.press("Reset");
    await expect.poll(() => form.bound()).toBe('["1\\n2",""]');
    await expect.poll(() => height(form.container)).toBe(one + line);
  });
});
