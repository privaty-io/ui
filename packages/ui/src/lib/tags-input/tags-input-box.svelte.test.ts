import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { cleanup, render } from "vitest-browser-svelte";
import { userEvent } from "vitest/browser";
import {
  announced,
  announcerReady,
  byId,
  clearAnnouncements,
  part,
  pointerAway,
} from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import TextInput from "../text-input/text-input.svelte";
import { type Changed, press, tagsPage, typed } from "./tags-input.fixture.js";

beforeAll(announcerReady);

function height(root: ParentNode, name: string): number {
  return part(root, name).getBoundingClientRect().height;
}

afterEach(async () => {
  cleanup();
  clearAnnouncements();
  await pointerAway();
});

describe("TagsInput, presses on its box", () => {
  it("removes a tag for its button, and leaves the draft and the focus where they are", async () => {
    const page = await typed("draft", { initial: ["a", "b"] });
    await userEvent.click(page.stops().at(0) ?? document.body);
    expect(page.value()).toBe('["b"]');
    expect(page.input.value).toBe("draft");
    expect(document.activeElement).toBe(page.input);
  });

  it("removes every tag for the clear button, with focus in the field", async () => {
    const onvaluechange = vi.fn<Changed>();
    const page = await tagsPage({ initial: ["a", "b"], tags: { onvaluechange } });
    expect(page.part("tags-input.clear")?.ariaLabel).toBe("Clear all");
    await userEvent.click(page.part("tags-input.clear") ?? document.body);
    expect(page.value()).toBe("[]");
    expect(onvaluechange).toHaveBeenCalledExactlyOnceWith([], {
      action: "clear",
      tags: ["a", "b"],
    });
    expect(document.activeElement).toBe(page.input);
    expect(page.part("tags-input.clear")).toBeNull();
    await expect.poll(() => announced()).toEqual(["All values removed"]);
  });

  it("gives the field focus for a press on a part of the box that takes none", async () => {
    const page = await tagsPage({ initial: ["a"] });
    await userEvent.click(page.part("tag.label") ?? document.body);
    expect(document.activeElement).toBe(page.input);
    expect(page.value()).toBe('["a"]');
  });

  it.for([{ clearable: false }, { readonly: true }, { disabled: true }])(
    "has no clear button with %o",
    async (tags) => {
      const page = await tagsPage({ initial: ["a"], tags });
      expect(page.part("tags-input.clear")).toBeNull();
    },
  );
});

describe("TagsInput, its states", () => {
  it("can be focused while read-only, and takes nothing and gives nothing up", async () => {
    const page = await typed("x{Backspace}{ArrowLeft}", {
      initial: ["a"],
      tags: { readonly: true },
    });
    expect(page.input.readOnly).toBe(true);
    expect(document.activeElement).toBe(page.input);
    expect(page.value()).toBe('["a"]');
    expect(page.stops()).toEqual([]);
    expect("readonly" in page.root.dataset).toBe(true);
  });

  it("is out of reach while disabled, with tags that cannot be removed", async () => {
    const page = await tagsPage({ initial: ["a"], tags: { disabled: true } });
    expect(page.input.disabled).toBe(true);
    expect(page.stops()).toEqual([]);
    expect(page.shown()).toEqual(["a"]);
    page.get("before").focus();
    await press("{Tab}");
    expect(document.activeElement).toBe(page.get("after"));
  });

  it("rests a floating label only with no tags, no draft and no focus", async () => {
    const page = await tagsPage({ tags: { labelPlacement: "floating", placeholder: "Add" } });
    const floated = (): boolean => "floated" in page.root.dataset;
    expect(floated()).toBe(false);
    page.input.focus();
    await expect.poll(floated).toBe(true);
    await press("x{Tab}");
    expect(page.value()).toBe('["x"]');
    expect(floated()).toBe(true);
    page.set([]);
    await expect.poll(floated).toBe(false);
  });
});

describe("TagsInput, what it says of itself", () => {
  it("is a text field described by the values it holds, beside a list of them", async () => {
    const page = await tagsPage({ initial: ["a", "b"], tags: { description: "Help", id: "k" } });
    const { input } = page;
    expect(input.id).toBe("k");
    expect(input.type).toBe("text");
    expect(input.getAttribute("enterkeyhint")).toBe("done");
    expect(input.autocomplete).toBe("off");
    expect(page.part("field.label")?.getAttribute("for")).toBe("k");
    expect(input.getAttribute("aria-describedby")).toBe("k-description k-values");
    expect(byId("k-values")?.textContent).toBe("a, b");
    const list = part(page.container, "tags-input.tags");
    expect(list.tagName).toBe("UL");
    expect(list.role).toBe("list");
    expect(list.ariaLabel).toBe("Entered values");
    expect([...list.children].map((item) => item.tagName)).toEqual(["LI", "LI"]);
    expect(page.stops().map((stop) => stop.textContent.trim())).toEqual(["Remove", "Remove"]);
    const names = page.stops().map((stop) => stop.getAttribute("aria-labelledby") ?? "");
    expect(names.map((ids) => ids.split(" ").map((id) => byId(id)?.textContent.trim()))).toEqual([
      ["Remove", "a"],
      ["Remove", "b"],
    ]);
  });

  it("has no list, and shows its placeholder, only while it holds no tags", async () => {
    const page = await tagsPage({ tags: { placeholder: "Add a keyword" } });
    expect(page.part("tags-input.tags")).toBeNull();
    expect(page.input.hasAttribute("aria-describedby")).toBe(false);
    expect(page.input.placeholder).toBe("Add a keyword");
    expect("filled" in page.root.dataset).toBe(false);
    page.input.focus();
    await press("x");
    expect("filled" in page.root.dataset).toBe(true);
    await press("{Enter}");
    expect(page.input.placeholder).toBe("");
    expect("filled" in page.root.dataset).toBe(true);
  });
});

describe("TagsInput, the size of its box", () => {
  it.for(["sm", "md", "lg"] as const)(
    "is as tall as a text input at %s, empty and with a tag",
    async (size) => {
      const text = await render(TextInput, { label: "Text", size });
      const expected = height(text.container, "text-input.control");
      const empty = await tagsPage({ tags: { size } });
      expect(height(empty.container, "tags-input.control")).toBe(expected);
      const one = await tagsPage({ initial: ["a"], tags: { size } });
      expect(height(one.container, "tags-input.control")).toBe(expected);
    },
  );

  it("grows by lines when its tags and its field do not fit in one, and cuts a long tag off", async () => {
    const long = "a tag whose text is far too long for a box this narrow";
    const page = await tagsPage({ initial: ["one", "two", "three", "four", long] });
    const box = part(page.container, "tags-input.control");
    const line = box.getBoundingClientRect().height;
    page.root.style.width = "12rem";
    await expect.poll(() => box.getBoundingClientRect().height).toBeGreaterThan(line * 2);
    const content = part(page.container, "tags-input.content").getBoundingClientRect();
    const tags = [...page.container.querySelectorAll('[data-ui="tag"]')];
    const rights = tags.map((tag) => tag.getBoundingClientRect().right);
    expect(Math.max(...rights)).toBeLessThanOrEqual(content.right + 0.5);
    // The field has a line of its own rather than a sliver of one.
    expect(page.input.getBoundingClientRect().width).toBeGreaterThanOrEqual(96);
  });
});
