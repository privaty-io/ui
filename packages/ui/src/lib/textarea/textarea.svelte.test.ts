import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { bound } from "../field/hosts.fixture.js";
import {
  announced,
  announcerReady,
  clearAnnouncements,
  part,
  parts,
  pointerAway,
  px,
} from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import { inputOf, textareas } from "./textarea.fixture.js";
import Textarea from "./textarea.svelte";
import type { TextareaChangeDetail, TextareaCommitDetail } from "./types.js";

type Change = (value: string, detail: TextareaChangeDetail) => void;
type Commit = (value: string, detail: TextareaCommitDetail) => void;

function counter(root: HTMLElement): HTMLElement {
  return part(root, "textarea.counter");
}

beforeAll(announcerReady);

afterEach(async () => {
  vi.restoreAllMocks();
  clearAnnouncements();
  await pointerAway();
});

describe("Textarea", () => {
  it("renders the field's parts around a textarea that carries the id", async () => {
    const [root] = await textareas([
      { id: "notes", value: "One\nTwo", error: "Wrong", description: "Help", required: true },
    ]);
    const area = inputOf(root);
    expect(area.tagName).toBe("TEXTAREA");
    expect(area.id).toBe("notes");
    expect(area.value).toBe("One\nTwo");
    expect(part(root, "field.label").getAttribute("for")).toBe("notes");
    expect(area.getAttribute("aria-describedby")).toBe("notes-error notes-description");
    expect(area.getAttribute("aria-invalid")).toBe("true");
    expect(area.getAttribute("aria-required")).toBe("true");
    expect(area.required).toBe(false);
  });

  it("binds both ways, starting from undefined", async () => {
    const { container, shown, set } = await bound(Textarea, { label: "Notes" });
    const area = inputOf(container);
    expect(shown()).toBe("undefined");
    await userEvent.type(area, "One");
    expect(shown()).toBe('"One"');
    set("Two\nlines");
    await expect.poll(() => area.value).toBe("Two\nlines");
    await userEvent.clear(area);
    expect(shown()).toBe('""');
  });

  it("reports every edit, commits on blur what it has not reported, and leaves Enter to the text", async () => {
    const onvaluechange = vi.fn<Change>();
    const onvaluecommit = vi.fn<Commit>();
    const [root] = await textareas([{ onvaluechange, onvaluecommit }]);
    const area = inputOf(root);
    await userEvent.type(area, "a{Enter}b");
    expect(area.value).toBe("a\nb");
    expect(onvaluechange).toHaveBeenCalledTimes(3);
    expect(onvaluechange).toHaveBeenLastCalledWith("a\nb", { reason: "input" });
    expect(onvaluecommit).not.toHaveBeenCalled();
    area.blur();
    area.focus();
    area.blur();
    expect(onvaluecommit.mock.calls).toEqual([["a\nb", { reason: "blur" }]]);
  });
});

describe("Textarea and Tab", () => {
  it("moves focus on Tab and inserts nothing", async () => {
    const [first, second] = await textareas([{}, {}]);
    await userEvent.type(inputOf(first), "a");
    await userEvent.tab();
    expect(document.activeElement).toBe(inputOf(second));
    expect(inputOf(first).value).toBe("a");
  });
});

describe("Textarea counter and limit", () => {
  it("counts the characters under the box, against the limit when there is one", async () => {
    const [plain, limited, none] = await textareas([
      { counter: true, value: "abc" },
      { counter: true, maxlength: 5, value: "abc" },
      { value: "abc" },
    ]);
    expect(counter(plain).textContent.trim()).toBe("3");
    expect(counter(limited).textContent.trim()).toBe("3 / 5");
    expect(parts(none, "textarea.counter")).toHaveLength(0);
    expect(inputOf(limited).getAttribute("aria-describedby")).toBe(counter(limited).id);
    await userEvent.type(inputOf(limited), "defg");
    expect(inputOf(limited).value).toBe("abcde");
    expect(counter(limited).textContent.trim()).toBe("5 / 5");
    expect(counter(limited).dataset.atLimit).toBe("");
    expect(counter(plain).dataset.atLimit).toBeUndefined();
  });

  it("says once that the text has reached the limit", async () => {
    const [root] = await textareas([{ maxlength: 3 }]);
    await userEvent.type(inputOf(root), "abcd");
    await expect.poll(() => announced()).toEqual(["Character limit reached"]);
    await userEvent.keyboard("{Backspace}c");
    await expect.poll(() => announced()).toHaveLength(2);
  });

  it("lets nothing more into text that is already over the limit, and never fails validation", async () => {
    const [root] = await textareas([{ maxlength: 3, value: "abcdef" }]);
    const area = inputOf(root);
    expect(area.hasAttribute("maxlength")).toBe(false);
    await userEvent.type(area, "g");
    expect(area.value).toBe("abcdef");
    expect(area.validity.valid).toBe(true);
    await userEvent.keyboard("{Backspace}{Backspace}{Backspace}");
    expect(area.maxLength).toBe(3);
  });
});

describe("Textarea states and placements", () => {
  it("floats its label from the start, and shows the placeholder under it", async () => {
    const still = { class: "grid w-80 gap-2 [--ui-duration-fast:0s]" };
    const floating = { labelPlacement: "floating", placeholder: "Write here" } as const;
    const [root] = await textareas([floating], still);
    const label = part(root, "field.label");
    expect(root.dataset.floated).toBe("");
    expect(getComputedStyle(label).fontSize).toBe("12px");
    expect(getComputedStyle(inputOf(root), "::placeholder").color).not.toBe("rgba(0, 0, 0, 0)");
    const area = inputOf(root);
    const firstLine = area.getBoundingClientRect().top + px(getComputedStyle(area).paddingTop);
    expect(firstLine).toBeGreaterThanOrEqual(label.getBoundingClientRect().bottom - 1);
  });

  it("takes every label placement, with the label at the first line beside the box", async () => {
    const placements = ["top", "start", "end", "floating", "hidden"] as const;
    const roots = await textareas(
      placements.map((labelPlacement) => ({ labelPlacement, rows: 4 })),
      { class: "grid w-80 gap-2 [--ui-field-label-width:100px]" },
    );
    expect(roots.map((root) => root.dataset.labelPlacement)).toEqual([...placements]);
    for (const root of roots) expect(inputOf(root).labels?.[0]).toBe(part(root, "field.label"));
    const start = roots[1];
    const label = part(start, "field.label").getBoundingClientRect();
    const box = part(start, "textarea.control").getBoundingClientRect();
    expect(label.top).toBe(box.top);
    expect(label.height).toBeLessThan(box.height / 2);
  });

  it("cannot be edited when disabled or read-only, and says which", async () => {
    const [off, locked] = await textareas([
      { value: "abc", disabled: true },
      { value: "abc", readonly: true },
    ]);
    expect(inputOf(off).disabled).toBe(true);
    expect(off.dataset.disabled).toBe("");
    expect(inputOf(locked).readOnly).toBe(true);
    expect(locked.dataset.readonly).toBe("");
    await userEvent.type(inputOf(locked), "d");
    expect(inputOf(locked).value).toBe("abc");
  });
});
