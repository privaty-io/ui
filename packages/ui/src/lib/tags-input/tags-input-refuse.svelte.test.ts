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
import { press, type Rejected, tagsPage, typed } from "./tags-input.fixture.js";

beforeAll(announcerReady);

afterEach(async () => {
  cleanup();
  clearAnnouncements();
  await pointerAway();
});

describe("TagsInput, a value it does not take", () => {
  it.for([
    ["duplicate", {}, "a", "Already added"],
    ["limit", { maxTags: 1 }, "b", "No more than 1 value"],
    ["invalid", { normalize: () => null }, "b", "That value is not allowed"],
  ] as const)("says why under the box for a %s, and keeps the text", async (row) => {
    const [reason, tags, text, message] = row;
    const onreject = vi.fn<Rejected>();
    const page = await typed(`${text}{Enter}`, { initial: ["a"], tags: { ...tags, onreject } });
    expect(page.value()).toBe('["a"]');
    expect(page.input.value).toBe(text);
    expect(onreject).toHaveBeenCalledExactlyOnceWith(text, { reason });
    expect(page.error()).toBe(message);
    expect(page.input.getAttribute("aria-describedby")).toContain(page.part("field.error")?.id);
    // A message and no state: nothing is invalid.
    expect("invalid" in page.root.dataset).toBe(false);
    expect(page.input.hasAttribute("aria-invalid")).toBe(false);
    await expect.poll(() => announced()).toEqual([`Keywords: ${message}`]);
  });

  it("says how many it takes, in the words for more than one", async () => {
    const page = await typed("c{Enter}", { initial: ["a", "b"], tags: { maxTags: 2 } });
    expect(page.error()).toBe("No more than 2 values");
  });

  it("refuses when the field is left as well, and keeps the text there", async () => {
    const page = await typed("a", { initial: ["a"] });
    await press("{Tab}");
    expect(document.activeElement).toBe(page.get("after"));
    await expect.poll(() => page.error()).toBe("Already added");
    expect(page.input.value).toBe("a");
  });
});

describe("TagsInput, how long it says so", () => {
  it("takes its message away with the next edit of the draft", async () => {
    const page = await typed("a{Enter}", { initial: ["a"] });
    expect(page.error()).toBe("Already added");
    await press("x");
    expect(page.error()).toBeUndefined();
    expect(page.input.value).toBe("ax");
  });

  it("takes it away with the next change of the tags, and leaves the draft", async () => {
    const page = await typed("a{Enter}", { initial: ["a", "b"] });
    expect(page.error()).toBe("Already added");
    await userEvent.click(page.stops().at(1) ?? document.body);
    expect(page.error()).toBeUndefined();
    expect(page.input.value).toBe("a");
    expect(page.value()).toBe('["a"]');
  });

  it("shows the consumer's error in place of its own, which marks the field", async () => {
    const page = await typed("a{Enter}", { initial: ["a"], tags: { error: "Pick another" } });
    expect(page.error()).toBe("Pick another");
    expect("invalid" in page.root.dataset).toBe(true);
    await press("x");
    expect(page.error()).toBe("Pick another");
  });

  it("leaves what a paste could not add in the field, joined by the first separator", async () => {
    const onreject = vi.fn<Rejected>();
    const tags = { maxTags: 3, separators: [";", ","], onreject };
    const page = await tagsPage({ initial: ["a"], tags });
    page.paste("a;b,c; d ");
    await expect.poll(() => page.shown()).toEqual(["a", "b", "c"]);
    expect(page.input.value).toBe("a;d");
    expect(onreject.mock.calls).toEqual([
      ["a", { reason: "duplicate" }],
      ["d", { reason: "limit" }],
    ]);
    expect(page.error()).toBe("Already added");
    // A separator that was left there ends nothing while the text is corrected.
    page.input.focus();
    await press("{End}x");
    expect(page.input.value).toBe("a;dx");
    expect(page.shown()).toHaveLength(3);
  });
});
