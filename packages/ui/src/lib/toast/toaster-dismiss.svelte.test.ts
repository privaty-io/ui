import { afterEach, describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { cleanup } from "vitest-browser-svelte";
import { dragBy, press, release, swipeBy, touchDown, touchUp } from "../gestures/swipe.fixture.js";
import { pointerAway, silence, stage } from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import { toast } from "./toast.js";
import { toasterPage, type Dismissed } from "./toaster.fixture.js";
import Toaster from "./toaster.svelte";

afterEach(async () => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  cleanup();
  toast.dismiss();
  await pointerAway();
});

describe("Toaster, dismissing a toast", () => {
  it("reports the close button, Escape and an action, and not toast.dismiss()", async () => {
    const ondismiss = vi.fn<Dismissed>();
    const page = await toasterPage({ toaster: { maxVisible: 4, duration: Infinity } });
    for (const title of ["One", "Two", "Three"]) toast(title, { ondismiss });
    toast("Four", { ondismiss, action: { label: "Undo", onclick: silence } });
    await expect.poll(page.titles).toHaveLength(4);
    await userEvent.click(page.piece("One", "close"));
    page.item("Two").focus();
    await userEvent.keyboard("{Escape}");
    await userEvent.click(page.piece("Four", "action"));
    await expect.poll(page.titles).toEqual(["Three"]);
    toast.dismiss();
    await expect.poll(page.titles).toEqual([]);
    expect(ondismiss.mock.calls.map(([detail]) => detail.reason)).toEqual([
      "close-button",
      "escape",
      "action",
    ]);
  });
});

describe("Toaster, a toast with an action", () => {
  it("keeps the toast while its action's promise runs, and when it rejects", async () => {
    const failure = new Error("could not undo");
    const reasons: unknown[] = [];
    const listener = (event: PromiseRejectionEvent): void => {
      reasons.push(event.reason);
      // Seen here, so the test run does not report it as its own failure.
      event.preventDefault();
      event.stopImmediatePropagation();
    };
    window.addEventListener("unhandledrejection", listener, { capture: true });
    const page = await toasterPage({ toaster: { maxVisible: 2 } });
    const undo = Promise.withResolvers<void>();
    const retry = Promise.withResolvers<void>();
    toast("Deleted", { action: { label: "Undo", onclick: () => undo.promise } });
    toast("Failed", { action: { label: "Retry", onclick: () => retry.promise } });
    await expect.poll(page.titles).toHaveLength(2);
    await userEvent.click(page.piece("Deleted", "action"));
    await userEvent.click(page.piece("Failed", "action"));
    expect(page.piece("Deleted", "action").getAttribute("aria-busy")).toBe("true");
    undo.resolve();
    retry.reject(failure);
    await expect.poll(page.titles).toEqual(["Failed"]);
    await expect.poll(() => reasons).toEqual([failure]);
    expect(page.piece("Failed", "action").hasAttribute("aria-busy")).toBe(false);
    window.removeEventListener("unhandledrejection", listener, { capture: true });
  });
});

describe("Toaster, a toast of another kind", () => {
  it("has no close button, no Escape and no swipe when it is not dismissible", async () => {
    const page = await toasterPage();
    toast("Syncing", { dismissible: false, loading: true });
    await expect.poll(page.titles).toEqual(["Syncing"]);
    const item = page.item("Syncing");
    expect([item.querySelector('[data-ui="toast.close"]'), "swipeGrip" in item.dataset]).toEqual([
      null,
      false,
    ]);
    item.focus();
    await userEvent.keyboard("{Escape}");
    press(item);
    await dragBy(300, 0);
    release();
    touchDown(item);
    await swipeBy(item, 300, 0);
    touchUp(item);
    expect(page.titles()).toEqual(["Syncing"]);
  });

  it("draws a toast with the page's snippet, which can dismiss it", async () => {
    const page = await toasterPage({ custom: true });
    toast("Mine", { duration: Infinity });
    await expect.poll(page.titles).toEqual(["Mine"]);
    const item = page.item("Mine");
    expect([
      item.querySelector('[data-ui="toast.title"]'),
      item.querySelector('[data-ui="toast.close"]') === null,
    ]).toEqual([null, false]);
    await userEvent.click(page.get("own"));
    await expect.poll(page.titles).toEqual([]);
  });
});

describe("Toaster, one toast for a request", () => {
  it("goes from loading to the result, with the tone of it", async () => {
    const page = await toasterPage({ toaster: { maxVisible: 2 } });
    const upload = Promise.withResolvers<{ name: string }>();
    const sync = Promise.withResolvers<undefined>();
    const followed = toast.promise(upload.promise, {
      loading: "Uploading",
      success: (file) => `Uploaded ${file.name}`,
      failure: "Upload failed",
    });
    const failing = toast.promise(() => sync.promise, {
      loading: { title: "Syncing", description: "A moment" },
      success: "Synced",
      failure: (error) => ({ title: "Sync failed", description: String(error) }),
    });
    await expect.poll(page.titles).toEqual(["Uploading", "Syncing"]);
    expect(page.items().map((item) => "loading" in item.dataset)).toEqual([true, true]);
    upload.resolve({ name: "report.pdf" });
    sync.reject(new Error("offline"));
    await expect.poll(page.titles).toEqual(["Uploaded report.pdf", "Sync failed"]);
    expect(page.items().map((item) => [item.dataset.tone, "loading" in item.dataset])).toEqual([
      ["positive", false],
      ["critical", false],
    ]);
    expect(page.piece("Sync failed", "description").textContent.trim()).toBe("Error: offline");
    await expect(followed).resolves.toEqual({ name: "report.pdf" });
    await expect(failing).rejects.toThrow("offline");
  });
});

describe("Toaster, what it is told", () => {
  it("takes its defaults and its labels from config", async () => {
    await stage(Toaster, [{}], {
      config: {
        defaults: { Toaster: { placement: "top-start", maxVisible: 1, hotkey: "F6" } },
        labels: { toast: { close: "Luk", region: (key) => `Beskeder (${key ?? "ingen"})` } },
      },
    });
    toast("One", { duration: Infinity });
    toast("Two");
    await expect.poll(() => document.querySelectorAll('[data-ui="toast"]').length).toBe(1);
    const region = document.querySelector<HTMLElement>('[data-ui="toaster"]');
    expect([
      region?.dataset.placement,
      region?.getAttribute("aria-label"),
      region?.getAttribute("aria-keyshortcuts"),
      region?.querySelector('[data-ui="toast.close"]')?.getAttribute("aria-label"),
    ]).toEqual(["top-start", "Beskeder (F6)", "F6", "Luk"]);
  });

  it("warns about a second toaster, and about a toast nothing on screen can remove", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(silence);
    const page = await toasterPage({ second: true });
    toast("Stuck", { dismissible: false, duration: Infinity });
    await expect.poll(page.titles).toEqual(["Stuck", "Stuck"]);
    const said = warn.mock.calls.map(([message]) => String(message)).join("\n");
    expect(said).toContain("Toaster: two are mounted");
    expect(said).toContain("nothing on screen can remove this toast");
  });

  it("warns when a toast is raised and no toaster is mounted", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(silence);
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    toast("Lost");
    vi.advanceTimersByTime(2000);
    expect(warn.mock.calls.map(([message]) => String(message))).toEqual([
      expect.stringContaining("no Toaster is mounted"),
    ]);
  });
});
