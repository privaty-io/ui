import { flushSync } from "svelte";
import { afterEach, describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { cleanup } from "vitest-browser-svelte";
import { press, release } from "../gestures/swipe.fixture.js";
import { pointerAway, silence } from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import { toast } from "./toast.js";
import { toasterPage, type Dismissed } from "./toaster.fixture.js";

// Time is the test's: a lifetime is checked to the millisecond, and nothing waits for one.
function holdTimers(): void {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "performance"] });
}

function pass(milliseconds: number): void {
  flushSync();
  vi.advanceTimersByTime(milliseconds);
  flushSync();
}

afterEach(async () => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  cleanup();
  toast.dismiss();
  await pointerAway();
});

describe("Toaster, showing toasts", () => {
  it("shows a toast for each call form, as an item of its list, and takes no focus", async () => {
    const page = await toasterPage();
    page.get("before").focus();
    const first = toast("Saved");
    const second = toast({ title: "Copied", description: "To the clipboard", id: "copy" });
    await expect.poll(page.titles).toEqual(["Saved", "Copied"]);
    expect([first.startsWith("toast-"), second]).toEqual([true, "copy"]);
    const item = page.item("Copied");
    expect([
      item.tagName,
      item.parentElement?.tagName,
      item.getAttribute("role"),
      item.getAttribute("aria-busy"),
      item.tabIndex,
    ]).toEqual(["LI", "OL", null, null, -1]);
    expect(page.piece("Copied", "description").textContent.trim()).toBe("To the clipboard");
    expect([page.focused(), page.region.matches(":popover-open")]).toEqual(["Before", true]);
  });

  it("shows as many as maxVisible, and the next one when a place is free", async () => {
    const page = await toasterPage({ toaster: { maxVisible: 2, duration: Infinity } });
    for (const title of ["One", "Two", "Three"]) toast(title);
    await expect.poll(page.titles).toEqual(["One", "Two"]);
    await userEvent.click(page.piece("One", "close"));
    await expect.poll(page.titles).toEqual(["Two", "Three"]);
    toast.dismiss("toast-0");
    expect(page.titles()).toEqual(["Two", "Three"]);
  });
});

describe("Toaster, how toasts are drawn", () => {
  it("puts the newest nearest the edge the region is at", async () => {
    const page = await toasterPage({ toaster: { placement: "top", duration: Infinity } });
    toast("One");
    toast("Two");
    await expect.poll(page.titles).toEqual(["Two", "One"]);
    expect(page.region.dataset.placement).toBe("top");
  });

  it("draws the icon of its tone, a spinner while it loads, and none when told so", async () => {
    const page = await toasterPage({ toaster: { maxVisible: 4, duration: Infinity } });
    toast("Failed", { tone: "critical" });
    toast("Working", { loading: true, tone: "info" });
    toast("Plain", { tone: "positive", icon: false });
    toast("Neutral");
    await expect.poll(page.titles).toHaveLength(4);
    const drawn = page
      .items()
      .map((item) => [
        item.dataset.tone,
        item.querySelector('[data-ui="toast.icon"]') !== null,
        item.querySelector('[data-ui="spinner"]')?.getAttribute("aria-hidden") ?? null,
        "loading" in item.dataset,
      ]);
    expect(drawn).toEqual([
      ["critical", true, null, false],
      ["info", true, "true", true],
      ["positive", false, null, false],
      ["neutral", false, null, false],
    ]);
  });
});

// With the timers held, an awaited press or poll moves the held clock on by itself, 50 ms a
// retry. Nothing is awaited between a toast being raised and its time being checked.
function raised(): void {
  flushSync();
}

describe("Toaster, how long a toast stays", () => {
  it("leaves after five seconds, or after the time it says, and tells why", async () => {
    const ondismiss = vi.fn<Dismissed>();
    const page = await toasterPage();
    holdTimers();
    toast("Saved", { ondismiss });
    toast("Brief", { duration: 1000 });
    raised();
    expect(page.titles()).toEqual(["Saved", "Brief"]);
    pass(1000);
    expect(page.titles()).toEqual(["Saved"]);
    pass(3999);
    expect(page.titles()).toEqual(["Saved"]);
    pass(1);
    expect(page.titles()).toEqual([]);
    expect(ondismiss.mock.calls).toEqual([[{ reason: "timeout" }]]);
  });

  it("stays with an action, when critical and while loading, unless it says a time", async () => {
    const page = await toasterPage({ toaster: { maxVisible: 6, duration: 2000 } });
    holdTimers();
    const action = { label: "Undo", onclick: silence };
    toast("Plain");
    toast("Acts", { action });
    toast("Failed", { tone: "critical" });
    toast("Working", { loading: true });
    toast("Acts briefly", { action, duration: 2000 });
    toast("Never", { duration: Infinity });
    raised();
    expect(page.titles()).toHaveLength(6);
    pass(60_000);
    expect(page.titles()).toEqual(["Acts", "Failed", "Working", "Never"]);
  });
});

describe("Toaster, when time stands still", () => {
  it("stands still with focus inside, under the pointer and with a pointer down", async () => {
    const page = await toasterPage();
    holdTimers();
    toast("Saved");
    raised();
    pass(3000);
    // Each of the three holds it alone, one handing over to the next.
    page.item("Saved").focus();
    pass(10_000);
    await userEvent.hover(page.item("Saved"));
    // Firefox under load says the pointer has moved before the page has heard of it.
    await expect.poll(() => page.item("Saved").matches(":hover")).toBe(true);
    page.get("before").focus();
    pass(10_000);
    press(page.item("Saved"));
    await pointerAway();
    await expect.poll(() => page.item("Saved").matches(":hover")).toBe(false);
    pass(10_000);
    expect(page.titles()).toEqual(["Saved"]);
    // It goes on with what was left of its time.
    release();
    pass(1999);
    expect(page.titles()).toEqual(["Saved"]);
    pass(1);
    expect(page.titles()).toEqual([]);
  });

  it("stands still while the page is not looked at", async () => {
    const page = await toasterPage();
    holdTimers();
    const hidden = vi.spyOn(document, "hidden", "get").mockReturnValue(true);
    document.dispatchEvent(new Event("visibilitychange"));
    toast("Saved");
    pass(10_000);
    expect(page.titles()).toEqual(["Saved"]);
    hidden.mockReturnValue(false);
    document.dispatchEvent(new Event("visibilitychange"));
    pass(4999);
    expect(page.titles()).toEqual(["Saved"]);
    pass(1);
    expect(page.titles()).toEqual([]);
  });
});

describe("Toaster, when a toast's time starts again", () => {
  it("starts again when a toast is replaced or updated, and when it is shown", async () => {
    const page = await toasterPage({ toaster: { maxVisible: 1 } });
    holdTimers();
    toast("Offline", { id: "net" });
    toast("Waiting");
    raised();
    expect(page.titles()).toEqual(["Offline"]);
    pass(4000);
    toast("Online", { id: "net" });
    pass(4000);
    toast.update("net", { description: "For a minute now" });
    pass(4999);
    expect(page.titles()).toEqual(["Online"]);
    expect(page.piece("Online", "description").textContent.trim()).toBe("For a minute now");
    // The one that waited has all of its time from the moment it shows.
    pass(1);
    expect(page.titles()).toEqual(["Waiting"]);
    pass(4999);
    expect(page.titles()).toEqual(["Waiting"]);
    pass(1);
    expect(page.titles()).toEqual([]);
  });
});

describe("Toaster, when the window loses focus", () => {
  it("keeps a focused toast's time still, until focus is seen somewhere else", async () => {
    const page = await toasterPage();
    holdTimers();
    toast("Saved");
    raised();
    const item = page.item("Saved");
    item.focus();
    vi.spyOn(document, "hasFocus").mockReturnValue(false);
    item.dispatchEvent(new FocusEvent("focusout", { bubbles: true }));
    pass(10_000);
    expect(page.titles()).toEqual(["Saved"]);
    // The window is back, and what has the focus now is not a toast.
    page.get("before").dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
    pass(5000);
    expect(page.titles()).toEqual([]);
  });
});
