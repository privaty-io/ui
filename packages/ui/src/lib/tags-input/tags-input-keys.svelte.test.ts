import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { cleanup } from "vitest-browser-svelte";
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
  document.documentElement.removeAttribute("dir");
  await pointerAway();
});

// Whether a key that reached the window was used up on its way.
function watchKey(key: string): () => boolean | undefined {
  let used: boolean | undefined;
  const note = (event: KeyboardEvent): void => {
    if (event.key === key) used = event.defaultPrevented;
  };
  window.addEventListener("keydown", note, { once: true });
  return () => used;
}

describe("TagsInput, the keys in its field", () => {
  it("edits the draft with Backspace, and takes the last tag away once it is empty", async () => {
    const onvaluechange = vi.fn<Changed>();
    const page = await typed("xy{Backspace}", { initial: ["a", "b"], tags: { onvaluechange } });
    expect(page.input.value).toBe("x");
    await press("{Backspace}");
    expect(page.shown()).toEqual(["a", "b"]);
    await press("{Backspace}");
    expect(page.shown()).toEqual(["a"]);
    expect(onvaluechange).toHaveBeenCalledExactlyOnceWith(["a"], { action: "remove", tags: ["b"] });
    expect(document.activeElement).toBe(page.input);
    await expect.poll(() => announced()).toEqual(["b removed"]);
  });

  it("empties the draft for Escape and uses the key up, which is not its own otherwise", async () => {
    const page = await typed("x", { initial: ["a"] });
    const first = watchKey("Escape");
    await press("{Escape}");
    expect(first()).toBe(true);
    expect(page.input.value).toBe("");
    expect(page.value()).toBe('["a"]');
    const second = watchKey("Escape");
    await press("{Escape}");
    expect(second()).toBe(false);
  });

  it("goes to the last tag for ArrowLeft at the start of the text, and not from further in", async () => {
    const page = await typed("xy{ArrowLeft}{ArrowLeft}", { initial: ["a", "b"] });
    expect(document.activeElement).toBe(page.input);
    expect(page.input.selectionStart).toBe(0);
    await press("{ArrowLeft}");
    expect(page.onTag()).toBe("b");
    // The draft is no tag for it: the control was not left.
    expect(page.input.value).toBe("xy");
    expect(page.value()).toBe('["a","b"]');
  });

  it("is one tab stop, whatever it holds", async () => {
    const page = await tagsPage({ initial: ["a", "b"] });
    expect(page.stops().map((stop) => stop.tabIndex)).toEqual([-1, -1]);
    expect(page.part("tags-input.clear")?.tabIndex).toBe(-1);
    page.get("before").focus();
    await press("{Tab}");
    expect(document.activeElement).toBe(page.input);
    await press("{Tab}");
    expect(document.activeElement).toBe(page.get("after"));
    await press("{Shift>}{Tab}{Tab}{/Shift}");
    expect(document.activeElement).toBe(page.get("before"));
  });
});

describe("TagsInput, the keys on a tag", () => {
  it("moves between the tags with the arrows, and back to the field", async () => {
    const page = await typed("{ArrowLeft}", { initial: ["a", "b", "c"] });
    expect(page.onTag()).toBe("c");
    expect(document.activeElement?.matches(":focus-visible")).toBe(true);
    await press("{ArrowLeft}");
    expect(page.onTag()).toBe("b");
    await press("{Home}{ArrowLeft}");
    expect(page.onTag()).toBe("a");
    await press("{ArrowRight}");
    expect(page.onTag()).toBe("b");
    await press("{End}");
    expect(document.activeElement).toBe(page.input);
    await press("{ArrowLeft}{ArrowRight}");
    expect(document.activeElement).toBe(page.input);
  });

  it.for(["{Backspace}", "{Delete}", "{Enter}", " "])(
    "removes the tag for '%s', with focus back in the field",
    async (key) => {
      const page = await typed("{ArrowLeft}{ArrowLeft}", { initial: ["a", "b", "c"] });
      expect(page.onTag()).toBe("b");
      await press(key);
      await expect.poll(() => page.shown()).toEqual(["a", "c"]);
      expect(document.activeElement).toBe(page.input);
      expect(page.input.value).toBe("");
    },
  );

  it("types in the field for a character", async () => {
    const page = await typed("{ArrowLeft}x", { initial: ["a"] });
    expect(document.activeElement).toBe(page.input);
    expect(page.input.value).toBe("x");
    expect(page.shown()).toEqual(["a"]);
  });

  it("goes the other way where text runs from right to left", async () => {
    document.documentElement.dir = "rtl";
    const page = await typed("{ArrowLeft}", { initial: ["a", "b"] });
    expect(document.activeElement).toBe(page.input);
    await press("{ArrowRight}");
    expect(page.onTag()).toBe("b");
    await press("{ArrowRight}");
    expect(page.onTag()).toBe("a");
    await press("{ArrowLeft}{ArrowLeft}");
    expect(document.activeElement).toBe(page.input);
  });
});
