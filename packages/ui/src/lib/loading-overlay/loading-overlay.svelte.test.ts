import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { cleanup } from "vitest-browser-svelte";
import { userEvent } from "vitest/browser";
import { announced, announcerReady, clearAnnouncements, wait } from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import { loadingPage } from "./loading-overlay.fixture.js";

beforeAll(async () => {
  await announcerReady();
});

afterEach(() => {
  cleanup();
  window.scrollTo(0, 0);
});

function box(element: Element | null): number[] {
  const rect = element?.getBoundingClientRect();
  return [rect?.left ?? -1, rect?.top ?? -1, rect?.width ?? -1, rect?.height ?? -1];
}

describe("LoadingOverlay, not loading", () => {
  it("is a plain wrapper that adds nothing", async () => {
    const page = await loadingPage({ named: false });
    const root = page.root();
    const content = page.part("content");
    expect("loading" in root.dataset).toBe(false);
    expect([root.getAttribute("role"), root.getAttribute("tabindex")]).toEqual([null, null]);
    expect(content?.inert).toBe(false);
    expect(content?.hasAttribute("aria-busy")).toBe(false);
    expect([page.part("veil"), page.part("status")]).toEqual([null, null]);
    expect(box(root)).toEqual(box(content));
    expect(getComputedStyle(content ?? root).opacity).toBe("1");
    expect(getComputedStyle(content ?? root).isolation).toBe("auto");
  });

  it("is a group when it has a name", async () => {
    const page = await loadingPage();
    expect(page.root().getAttribute("role")).toBe("group");
    expect(page.root().getAttribute("aria-label")).toBe("Orders");
  });
});

describe("LoadingOverlay, loading", () => {
  it("puts its content out of reach at once, and shows the veil after the delay", async () => {
    const page = await loadingPage({ delay: "150ms" });
    const root = page.root();
    const content = page.part("content");
    page.set(true);
    await expect.poll(() => content?.inert).toBe(true);
    expect(content?.getAttribute("aria-busy")).toBe("true");
    expect(root.hasAttribute("aria-busy")).toBe(false);
    expect(["loading" in root.dataset, "veiled" in root.dataset]).toEqual([true, false]);
    expect(page.part("veil")).toBeNull();
    expect(getComputedStyle(content ?? root).opacity).toBe("1");
    expect(page.part("status")?.textContent.trim()).toBe("Loading");

    await expect.poll(() => page.part("veil")?.dataset.state).toBe("open");
    expect("veiled" in root.dataset).toBe(true);
    expect(getComputedStyle(content ?? root).opacity).toBe("0.5");
    expect(box(page.part("veil"))).toEqual(box(root));
    const spinner = page.part("spinner")?.querySelector<HTMLElement>('[data-ui="spinner"]');
    expect(spinner?.getAttribute("aria-hidden")).toBe("true");
    expect(spinner?.dataset.size).toBe("lg");
  });

  it("gives everything back when the load ends", async () => {
    const page = await loadingPage();
    await page.veiled();
    page.set(false);
    await expect.poll(() => page.part("veil")).toBeNull();
    const content = page.part("content");
    expect(content?.inert).toBe(false);
    expect(content?.hasAttribute("aria-busy")).toBe(false);
    expect("loading" in page.root().dataset).toBe(false);
    expect(page.part("status")).toBeNull();
    expect(getComputedStyle(content ?? page.root()).opacity).toBe("1");
  });
});

describe("LoadingOverlay, a short load and what a load keeps", () => {
  it("shows and says nothing for a load that is over before the delay", async () => {
    const page = await loadingPage({ delay: "150ms", overlay: { doneLabel: "Orders loaded" } });
    clearAnnouncements();
    page.set(true);
    await wait(40);
    page.set(false);
    await wait(200);
    expect(page.part("veil")).toBeNull();
    expect(announced()).toEqual([]);
  });

  it("keeps what its content held, and its size", async () => {
    const page = await loadingPage();
    const field = page.get("field") as HTMLInputElement;
    await userEvent.fill(field, "PO-1");
    page.get("scroller").scrollTop = 120;
    const size = box(page.root());
    await page.veiled();
    expect(box(page.root())).toEqual(size);
    expect(new FormData(page.get("form") as HTMLFormElement).get("reference")).toBe("PO-1");
    page.set(false);
    await expect.poll(() => page.part("veil")).toBeNull();
    expect(page.get("field")).toBe(field);
    expect([field.value, page.get("scroller").scrollTop]).toEqual(["PO-1", 120]);
  });
});

describe("LoadingOverlay, what it says", () => {
  it("announces its label when the veil shows, once, and holds it as text", async () => {
    const page = await loadingPage({ overlay: { label: "Loading orders" } });
    clearAnnouncements();
    await page.veiled();
    await expect.poll(() => announced()).toEqual(["Loading orders"]);
    expect(page.part("status")?.textContent.trim()).toBe("Loading orders");
    expect(page.part("status")?.hasAttribute("aria-live")).toBe(false);
    page.set(false);
    await expect.poll(() => page.part("veil")).toBeNull();
    await wait(60);
    expect(announced()).toEqual(["Loading orders"]);
    expect(announced("assertive")).toEqual([]);
  });

  it("announces the end with a done label", async () => {
    const page = await loadingPage({ overlay: { doneLabel: "Orders loaded" } });
    clearAnnouncements();
    await page.veiled();
    page.set(false);
    await expect.poll(() => announced()).toEqual(["Loading", "Orders loaded"]);
  });
});

describe("LoadingOverlay, the spinner", () => {
  it("stands in the middle of what can be seen of a region taller than the viewport", async () => {
    const page = await loadingPage({ tall: true });
    await page.veiled();
    const middle = (): number => {
      const rect = page.part("spinner")?.getBoundingClientRect();
      return Math.round((rect?.top ?? 0) + (rect?.height ?? 0) / 2);
    };
    const top = page.root().getBoundingClientRect().top;
    expect(top).toBeGreaterThan(0);
    expect(middle()).toBe(Math.round((top + window.innerHeight) / 2));
    window.scrollTo(0, 1200);
    await expect.poll(middle).toBe(Math.round(window.innerHeight / 2));
  });

  it("stands in the middle of a region that is seen whole", async () => {
    const page = await loadingPage();
    await page.veiled();
    const rect = page.part("spinner")?.getBoundingClientRect();
    const root = page.root().getBoundingClientRect();
    expect((rect?.top ?? 0) + (rect?.height ?? 0) / 2).toBeCloseTo(root.top + root.height / 2, 0);
    expect((rect?.left ?? 0) + (rect?.width ?? 0) / 2).toBeCloseTo(root.left + root.width / 2, 0);
  });
});
