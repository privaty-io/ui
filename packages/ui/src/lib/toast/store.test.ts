import { describe, expect, expectTypeOf, it, vi } from "vitest";
import { ToastStore } from "./store.svelte.js";
import { toast, toastStore } from "./toast.js";
import type { ToastDismissReason } from "./types.js";

type Dismissed = (detail: { reason: ToastDismissReason }) => void;

function storeOf(limit: number, titles: string[]): ToastStore {
  const store = new ToastStore();
  store.regions = 1;
  store.limit = limit;
  for (const title of titles) store.show({ title });
  return store;
}

const titles = (store: ToastStore): (string | undefined)[] =>
  store.shown.map((entry) => entry.toast.title);

describe("the toasts there are", () => {
  it("shows as many as there is room for, the oldest first, and none without a toaster", () => {
    const store = storeOf(2, ["One", "Two", "Three"]);
    expect(titles(store)).toEqual(["One", "Two"]);
    store.regions = 0;
    expect(titles(store)).toEqual([]);
  });

  it("gives the room of one that leaves to the next, and keeps the one leaving on screen", () => {
    const store = storeOf(2, ["One", "Two", "Three"]);
    store.leave("toast-1", "timeout");
    expect(store.shown.map((entry) => [entry.toast.title, entry.leaving, entry.reason])).toEqual([
      ["One", true, "timeout"],
      ["Two", false, null],
      ["Three", false, null],
    ]);
    store.remove(1);
    expect(titles(store)).toEqual(["Two", "Three"]);
  });

  it("replaces the toast that has an id, and adds one beside a toast that is leaving", () => {
    const store = storeOf(3, []);
    expect(store.show({ id: "net", title: "Offline" })).toBe("net");
    store.show({ id: "net", title: "Online", tone: "positive" });
    expect(store.entries.map((entry) => [entry.toast.title, entry.revision])).toEqual([
      ["Online", 1],
    ]);
    store.leave("net", null);
    store.show({ id: "net", title: "Offline again" });
    expect(store.entries.map((entry) => [entry.toast.title, entry.leaving])).toEqual([
      ["Online", true],
      ["Offline again", false],
    ]);
  });
});

describe("the toasts there are, changed and dismissed", () => {
  it("updates what it is given and keeps the rest, the id too", () => {
    const store = storeOf(3, []);
    const id = store.show({ title: "Uploading", description: "report.pdf", loading: true });
    store.update(id, { title: "Uploaded", loading: false, id: "other" });
    store.update("nothing", { title: "Lost" });
    expect(store.entries.map((entry) => [entry.toast, entry.revision])).toEqual([
      [{ id, title: "Uploaded", description: "report.pdf", loading: false }, 1],
    ]);
  });

  it("tells a toast why it leaves, and nobody when it is only taken away", () => {
    const store = storeOf(1, []);
    const ondismiss = vi.fn<Dismissed>();
    store.show({ title: "One", ondismiss });
    store.show({ title: "Two", ondismiss });
    store.show({ title: "Three", ondismiss });
    store.leave("toast-1", "close-button");
    expect(ondismiss.mock.calls).toEqual([[{ reason: "close-button" }]]);
    // Without an id it is all of them: the one waiting is gone at once.
    store.leave(undefined, null);
    expect(store.entries.map((entry) => [entry.toast.title, entry.leaving])).toEqual([
      ["One", true],
      ["Two", true],
    ]);
    expect(ondismiss).toHaveBeenCalledTimes(1);
    store.regions = 0;
    store.settle();
    expect(store.entries).toEqual([]);
  });
});

describe("toast() where there is no browser", () => {
  it("does nothing and still returns an id", () => {
    expect(toastStore()).toBeUndefined();
    expect([toast("Saved"), toast({ title: "Saved", id: "mine" })]).toEqual(["toast", "mine"]);
    toast.update("mine", { title: "Changed" });
    toast.dismiss();
    expect(toastStore()).toBeUndefined();
  });

  it("returns the promise it follows, with its value", async () => {
    const work = Promise.resolve({ name: "report.pdf" });
    const followed = toast.promise(work, { loading: "Saving", success: "Saved", failure: "No" });
    expectTypeOf(followed).toEqualTypeOf<Promise<{ name: string }>>();
    expect(followed).toBe(work);
    await expect(followed).resolves.toEqual({ name: "report.pdf" });
    const failing = toast.promise(() => Promise.reject(new Error("offline")), {
      loading: "Saving",
      success: "Saved",
      failure: String,
    });
    await expect(failing).rejects.toThrow("offline");
  });

  it("takes a title alone, or options that have one", () => {
    expectTypeOf(toast).toBeCallableWith("Saved", { tone: "positive" });
    expectTypeOf(toast).toBeCallableWith({ title: "Saved", duration: Infinity });
    // @ts-expect-error A toast without a title says nothing.
    expect(toast({ description: "Only this" })).toBe("toast");
  });
});
