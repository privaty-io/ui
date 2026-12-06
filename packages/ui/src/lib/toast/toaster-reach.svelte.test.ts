import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { page as browser, userEvent } from "vitest/browser";
import { cleanup } from "vitest-browser-svelte";
import { dragBy, press, release, swipeBy, touchDown, touchUp } from "../gestures/swipe.fixture.js";
import { fakeViewport } from "../layers/keyboard.fixture.js";
import {
  announced,
  announcerReady,
  clearAnnouncements,
  pointerAway,
  silence,
} from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import { toast } from "./toast.js";
import { toasterPage, type Dismissed } from "./toaster.fixture.js";

beforeAll(announcerReady);

beforeEach(() => {
  clearAnnouncements();
});

afterEach(async () => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  cleanup();
  toast.dismiss();
  await browser.viewport(1000, 700);
  await pointerAway();
});

const back = "{Shift>}{Tab}{/Shift}";
const open = (): boolean => document.querySelector('[role="dialog"][data-state="open"]') !== null;

describe("Toaster, with the keyboard", () => {
  it("goes to the newest toast with its key, with a ring, and back", async () => {
    const page = await toasterPage({ toaster: { duration: Infinity } });
    toast("One");
    toast("Two");
    await expect.poll(page.titles).toEqual(["One", "Two"]);
    page.get("before").focus();
    await userEvent.keyboard("{F8}");
    expect(page.focused()).toBe("toast:Two");
    expect(getComputedStyle(page.item("Two")).outlineWidth).not.toBe("0px");
    await userEvent.keyboard("{F8}");
    expect(page.focused()).toBe("Before");
  });

  it("has no key when it is told so", async () => {
    const page = await toasterPage({ toaster: { hotkey: null, duration: Infinity } });
    toast("One");
    await expect.poll(page.titles).toEqual(["One"]);
    page.get("before").focus();
    await userEvent.keyboard("{F8}");
    expect([
      page.focused(),
      page.region.getAttribute("aria-keyshortcuts"),
      page.region.getAttribute("aria-label"),
    ]).toEqual(["Before", null, "Notifications"]);
  });
});

describe("Toaster, with focus in it", () => {
  it("tabs through each toast and what is in it, and past either end to where it was", async () => {
    const page = await toasterPage({ toaster: { duration: Infinity } });
    toast("One", { action: { label: "Undo", onclick: silence } });
    toast("Two");
    await expect.poll(page.titles).toEqual(["One", "Two"]);
    page.get("before").focus();
    const stops: string[] = [];
    const step = async (keys: string): Promise<void> => {
      await userEvent.keyboard(keys);
      stops.push(page.focused());
    };
    await step("{F8}{Tab}");
    await step("{Tab}");
    await step(`{F8}${back}`);
    await step(back);
    await step(back);
    await step(back);
    expect(stops).toEqual([
      "toast.close:Two",
      "Before",
      "toast.close:One",
      "toast.action:One",
      "toast:One",
      "Before",
    ]);
  });

  it("hands focus to a neighbour when its toast is dismissed, and back at the end", async () => {
    const page = await toasterPage({ toaster: { duration: Infinity } });
    for (const title of ["One", "Two", "Three"]) toast(title);
    await expect.poll(page.titles).toHaveLength(3);
    page.get("before").focus();
    await userEvent.keyboard("{F8}{Escape}");
    await expect.poll(page.focused).toBe("toast:Two");
    page.item("One").focus();
    await userEvent.keyboard("{Escape}");
    await expect.poll(page.focused).toBe("toast:Two");
    await userEvent.keyboard("{Escape}");
    await expect.poll(page.focused).toBe("Before");
    expect(page.titles()).toEqual([]);
  });
});

describe("Toaster, over a dialog", () => {
  it("shows toasts over it, takes its keys there and gives focus back into it", async () => {
    const page = await toasterPage({ dialog: true, toaster: { duration: Infinity } });
    toast("Before it");
    await expect.poll(page.titles).toEqual(["Before it"]);
    page.set(true);
    await expect.poll(open).toBe(true);
    toast("Over it");
    await expect.poll(page.titles).toEqual(["Before it", "Over it"]);
    const seen = page.items().map((item) => {
      const box = item.getBoundingClientRect();
      return item.contains(document.elementFromPoint(box.left + 20, box.top + box.height / 2));
    });
    expect(seen).toEqual([true, true]);
    // What is said is heard over the dialog: the page is inert, and the announcer is not.
    await expect.poll(() => announced()).toContain("Over it");
    const regions = [...document.querySelectorAll<HTMLElement>('[data-ui^="announcer."]')];
    expect([
      page.get("before").closest("[inert]") !== null,
      regions.map((region) => region.inert),
    ]).toEqual([true, [false, false]]);
    page.get("inside").focus();
    await userEvent.keyboard("{F8}{Escape}");
    await expect.poll(page.focused).toBe("toast:Before it");
    await userEvent.keyboard("{Tab}{Tab}");
    expect([page.focused(), open(), page.titles()]).toEqual(["Inside", true, ["Before it"]]);
    // A press on a toast is no press beside the dialog.
    await userEvent.click(page.piece("Before it", "close"));
    await expect.poll(page.titles).toEqual([]);
    expect(open()).toBe(true);
  });
});

describe("Toaster, what is said", () => {
  it("says a toast once, its title and description, and a critical one assertively", async () => {
    const page = await toasterPage({ toaster: { duration: Infinity } });
    toast("Saved", { id: "saved", action: { label: "Undo", onclick: silence } });
    toast({ title: "Upload failed", description: "No answer.", tone: "critical" });
    await expect
      .poll(() => [announced(), announced("assertive")])
      .toEqual([["Saved"], ["Upload failed. No answer."]]);
    // The same words again say nothing more. Other words do.
    toast("Saved", { id: "saved", tone: "positive" });
    await expect.poll(() => page.item("Saved").dataset.tone).toBe("positive");
    toast.update("saved", { title: "Saved:", description: "twice" });
    await expect.poll(() => announced()).toEqual(["Saved", "Saved: twice"]);
    expect(announced("assertive")).toHaveLength(1);
  });
});

describe("Toaster, swiping a toast away", () => {
  it.for([
    ["bottom-end", false, 200, 0],
    ["bottom-start", false, -200, 0],
    ["bottom-end", true, -200, 0],
    ["top", false, 0, -40],
    ["bottom", false, 0, 40],
  ] as const)(
    "at %s (rtl: %s) a finger takes it out by %i, %i, and not the other way",
    async ([placement, rtl, dx, dy]) => {
      const ondismiss = vi.fn<Dismissed>();
      const page = await toasterPage({ rtl, toaster: { placement, duration: Infinity } });
      toast("Saved", { ondismiss });
      await expect.poll(page.titles).toEqual(["Saved"]);
      const item = page.item("Saved");
      touchDown(item);
      await swipeBy(item, -dx, -dy);
      touchUp(item);
      expect(page.titles()).toEqual(["Saved"]);
      touchDown(item);
      const taken = await swipeBy(item, dx, dy);
      touchUp(item);
      await expect.poll(page.titles).toEqual([]);
      expect([taken, ondismiss.mock.calls]).toEqual([true, [[{ reason: "swipe" }]]]);
    },
  );

  it("goes with a mouse as well, and moves with it", async () => {
    const page = await toasterPage({ toaster: { duration: Infinity } });
    toast("Saved");
    await expect.poll(page.titles).toEqual(["Saved"]);
    const item = page.item("Saved");
    press(item);
    await dragBy(200, 0);
    expect(["dragging" in item.dataset, getComputedStyle(item).translate]).toEqual([true, "200px"]);
    release();
    await expect.poll(page.titles).toEqual([]);
  });
});

describe("Toaster, on a narrow screen and on the way out", () => {
  it("shows one toast at a time, as wide as the screen less the margin", async () => {
    await browser.viewport(390, 700);
    const page = await toasterPage({ toaster: { placement: "top-end", duration: Infinity } });
    toast("One");
    toast("Two");
    await expect.poll(page.titles).toEqual(["One"]);
    const box = page.item("One").getBoundingClientRect();
    expect([box.left, box.width, box.top].map((length) => Math.round(length))).toEqual([
      16, 358, 16,
    ]);
  });

  // The keyboard takes 180 px at the bottom, and the browser has panned by 120.
  it.for([
    ["bottom-end", "bottom", 684, 504],
    ["top", "top", 16, 136],
  ] as const)(
    "stands in what an on-screen keyboard leaves to be seen, at %s",
    async ([placement, edge, free, kept]) => {
      const view = fakeViewport();
      const page = await toasterPage({ toaster: { duration: Infinity, placement } });
      toast("Saved");
      await expect.poll(page.titles).toEqual(["Saved"]);
      const at = (): number => Math.round(page.item("Saved").getBoundingClientRect()[edge]);
      expect(at()).toBe(free);
      view.resize(400, 120);
      await expect.poll(at).toBe(kept);
      view.resize(700);
      await expect.poll(at).toBe(free);
    },
  );

  it("collapses from its own height, out of reach while it does", async () => {
    const page = await toasterPage({ moving: true, toaster: { duration: Infinity } });
    toast("One");
    toast("Two");
    await expect.poll(page.titles).toHaveLength(2);
    const item = page.item("One");
    const { height } = item.getBoundingClientRect();
    await userEvent.click(page.piece("One", "close"));
    expect([item.dataset.state, item.inert]).toEqual(["closed", true]);
    expect(item.style.getPropertyValue("--ui-toast-height")).toBe(`${String(height)}px`);
    // A real transition: a browser under load takes more than a second over a tenth of one.
    await expect.poll(() => item.isConnected, { timeout: 3000 }).toBe(false);
    expect(document.querySelectorAll('[data-ui="toast"]')).toHaveLength(1);
  });
});
