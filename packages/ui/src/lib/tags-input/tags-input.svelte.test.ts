import { createRawSnippet } from "svelte";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { cleanup } from "vitest-browser-svelte";
import { userEvent } from "vitest/browser";
import {
  announced,
  announcerReady,
  clearAnnouncements,
  pointerAway,
} from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import { type Changed, press, tagsPage, typed } from "./tags-input.fixture.js";

beforeAll(announcerReady);

afterEach(async () => {
  cleanup();
  clearAnnouncements();
  await pointerAway();
});

describe("TagsInput, what turns the draft into a tag", () => {
  it("adds the draft for Enter, and reports it once", async () => {
    const onvaluechange = vi.fn<Changed>();
    const onvaluecommit = vi.fn<Changed>();
    const page = await typed(" design {Enter}", { tags: { onvaluechange, onvaluecommit } });
    expect(page.shown()).toEqual(["design"]);
    expect(page.value()).toBe('["design"]');
    expect(page.input.value).toBe("");
    expect(document.activeElement).toBe(page.input);
    const reported = [["design"], { action: "add", tags: ["design"] }];
    expect(onvaluechange.mock.calls).toEqual([reported]);
    expect(onvaluecommit.mock.calls).toEqual([reported]);
    await expect.poll(() => announced()).toEqual(["design added"]);
  });

  it("adds it for a separator, which is not typed", async () => {
    const page = await typed("a,b;c ", { tags: { separators: [",", ";", " "] } });
    expect(page.shown()).toEqual(["a", "b", "c"]);
    expect(page.input.value).toBe("");
    await press(",; ");
    expect(page.input.value).toBe("");
    expect(page.shown()).toHaveLength(3);
  });

  it.for([
    ["Tab", () => press("{Tab}")],
    ["a press outside", () => userEvent.click(document.querySelector("[data-test=outside]")!)],
  ] as const)("adds it when the field is left by %s", async ([, leave]) => {
    const page = await typed("design");
    await leave();
    await expect.poll(() => page.value()).toBe('["design"]');
    expect(page.input.value).toBe("");
  });

  it("drops a draft of nothing but space, without a word", async () => {
    const onvaluechange = vi.fn<Changed>();
    const page = await typed("   {Enter}", { tags: { onvaluechange } });
    expect(page.input.value).toBe("");
    expect(page.error()).toBeUndefined();
    expect(onvaluechange).not.toHaveBeenCalled();
  });
});

describe("TagsInput, left by a press", () => {
  it("takes the draft as the press ends, so a button that its box would push away is pressed", async () => {
    const pressed = vi.fn<(value: string) => void>();
    const page = await typed("a draft that is too long for its line");
    page.root.style.width = "12rem";
    page.get("after").addEventListener("click", () => {
      // By the click the draft is a tag: a form that the button submits has it.
      pressed(page.value());
    });
    const box = page.part("tags-input.control") ?? document.body;
    const line = box.getBoundingClientRect().height;
    await userEvent.click(page.get("after"));
    expect(pressed).toHaveBeenCalledExactlyOnceWith('["a draft that is too long for its line"]');
    // It did move, once the press was over: the field has a line of its own now.
    expect(box.getBoundingClientRect().height).toBeGreaterThan(line);
  });

  it("takes it at once when a key leaves, and when a press ends where focus came back", async () => {
    const page = await typed("one{Tab}");
    expect(page.value()).toBe('["one"]');
    page.input.focus();
    await press("two");
    // The press takes focus away and a script gives it back: the control was not left.
    page.get("after").addEventListener("mousedown", () => {
      setTimeout(() => {
        page.input.focus();
      });
    });
    await userEvent.click(page.get("after"), { delay: 50 });
    expect(page.value()).toBe('["one"]');
    expect(page.input.value).toBe("two");
  });
});

describe("TagsInput, a paste", () => {
  it("splits what is pasted on separators, line breaks and tabs, and adds every piece", async () => {
    const onvaluechange = vi.fn<Changed>();
    const page = await tagsPage({ initial: ["x"], tags: { onvaluechange } });
    page.paste("a, b\nc\td,");
    await expect.poll(() => page.shown()).toEqual(["x", "a", "b", "c", "d"]);
    expect(onvaluechange).toHaveBeenCalledExactlyOnceWith(["x", "a", "b", "c", "d"], {
      action: "add",
      tags: ["a", "b", "c", "d"],
    });
    expect(page.input.value).toBe("");
    await expect.poll(() => announced()).toEqual(["4 added"]);
  });

  it("takes the draft with it, where the cursor stands", async () => {
    const page = await typed("ab{ArrowLeft}");
    page.paste("X,Y");
    await expect.poll(() => page.shown()).toEqual(["aX", "Yb"]);
  });
});

describe("TagsInput and its value", () => {
  it("shows a value that is set from outside, and reports nothing for it", async () => {
    const onvaluechange = vi.fn<Changed>();
    const page = await tagsPage({ initial: ["a"], tags: { onvaluechange } });
    expect(page.shown()).toEqual(["a"]);
    page.set(["b", "c"]);
    await expect.poll(() => page.shown()).toEqual(["b", "c"]);
    page.set(undefined);
    await expect.poll(() => page.shown()).toEqual([]);
    expect(onvaluechange).not.toHaveBeenCalled();
  });

  it("starts from undefined, and writes a list from then on, an empty one too", async () => {
    const page = await typed("a{Enter}");
    expect(page.value()).toBe('["a"]');
    await press("{Backspace}");
    expect(page.value()).toBe("[]");
    expect(page.part("tags-input.tags")).toBeNull();
  });

  it("turns what was typed into the tag with `normalize`", async () => {
    const page = await typed(" Ada@Example.com {Enter}", {
      tags: { normalize: (text) => text.trim().toLowerCase() },
    });
    expect(page.value()).toBe('["ada@example.com"]');
  });

  it("takes a value twice where that is allowed", async () => {
    const page = await tagsPage({ initial: ["a"], tags: { allowDuplicates: true } });
    page.input.focus();
    await press("a{Enter}");
    expect(page.shown()).toEqual(["a", "a"]);
    expect(page.stops()).toHaveLength(2);
  });

  it("draws what is in a tag with the snippet it is given, and keeps the tag's button", async () => {
    const tag = createRawSnippet<[{ tag: string }]>((args) => ({
      render: () => `<b>#${args().tag}</b>`,
    }));
    const page = await tagsPage({ initial: ["a"], tags: { tag } });
    expect(page.part("tag.label")?.innerHTML).toContain("<b>#a</b>");
    expect(page.stops()).toHaveLength(1);
  });
});
