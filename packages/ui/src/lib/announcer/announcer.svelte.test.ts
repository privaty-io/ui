import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { announced, clearAnnouncements, wait } from "../testing/stage.fixture.js";
import { announce, pageHasSettled, prepareAnnouncer } from "./announcer.js";

function region(politeness: "polite" | "assertive"): HTMLElement | null {
  return document.querySelector(`[data-ui="announcer.${politeness}"]`);
}

beforeEach(() => {
  clearAnnouncements();
});

describe("the announcer", () => {
  // First in the file on purpose: it needs a page nothing has announced on yet.
  it("has no regions until something asks, and then two that are there to stay", async () => {
    expect(region("polite")).toBeNull();
    expect(pageHasSettled()).toBe(false);

    prepareAnnouncer();
    const polite = region("polite");
    const assertive = region("assertive");
    expect(polite?.getAttribute("role")).toBe("status");
    expect(polite?.getAttribute("aria-live")).toBe("polite");
    expect(assertive?.getAttribute("role")).toBe("alert");
    expect(assertive?.getAttribute("aria-live")).toBe("assertive");
    // What is rendered together with the first component is the page as it loaded.
    expect(pageHasSettled()).toBe(false);

    prepareAnnouncer();
    expect(document.querySelectorAll('[data-ui^="announcer."]')).toHaveLength(2);
    await expect.poll(() => pageHasSettled()).toBe(true);
  });

  it("takes no room and cannot be seen", () => {
    const polite = region("polite");
    expect(polite?.getBoundingClientRect().width).toBe(1);
    expect(polite?.getBoundingClientRect().height).toBe(1);
    expect(polite && getComputedStyle(polite).position).toBe("absolute");
  });
});

describe("announce", () => {
  it("puts a message in the polite region unless told otherwise", async () => {
    announce("3 results");
    await expect.poll(() => announced("polite")).toEqual(["3 results"]);
    expect(announced("assertive")).toEqual([]);
  });

  it("puts a failure the user has to act on in the assertive region", async () => {
    announce("Could not save", { politeness: "assertive" });
    await expect.poll(() => announced("assertive")).toEqual(["Could not save"]);
    expect(announced("polite")).toEqual([]);
  });

  it("announces the same message again when it is sent again", async () => {
    announce("Copied");
    announce("Copied");
    await expect.poll(() => announced()).toEqual(["Copied", "Copied"]);
  });

  it("says nothing for an empty message", async () => {
    announce("   ");
    await wait(30);
    expect(announced()).toEqual([]);
  });

  it("holds text as text", async () => {
    announce("<b>bold</b>");
    await expect.poll(() => announced()).toEqual(["<b>bold</b>"]);
    expect(region("polite")?.querySelector("b")).toBeNull();
  });
});

describe("a message in the announcer", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("is taken out again, so nobody finds it later", () => {
    // The clock is left alone: the announcer reads it to know how old its regions are.
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    announce("Saved");
    expect(announced()).toEqual(["Saved"]);
    vi.advanceTimersByTime(6000);
    expect(announced()).toEqual(["Saved"]);
    vi.advanceTimersByTime(2000);
    expect(announced()).toEqual([]);
    expect(region("polite")).not.toBeNull();
  });
});
