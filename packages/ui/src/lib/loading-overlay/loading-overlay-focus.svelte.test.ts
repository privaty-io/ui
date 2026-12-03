import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup } from "vitest-browser-svelte";
import { userEvent } from "vitest/browser";
import { pointerAway, silence } from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import { loadingPage } from "./loading-overlay.fixture.js";

afterEach(async () => {
  vi.restoreAllMocks();
  cleanup();
  await pointerAway();
});

describe("LoadingOverlay and focus", () => {
  it("takes focus that was inside onto its root, and gives it back", async () => {
    const page = await loadingPage();
    page.get("inside").focus();
    page.set(true);
    await expect.poll(() => document.activeElement).toBe(page.root());
    expect(page.root().getAttribute("tabindex")).toBe("-1");
    page.set(false);
    await expect.poll(() => document.activeElement).toBe(page.get("inside"));
    expect(page.root().hasAttribute("tabindex")).toBe(false);
  });

  it("keeps focus on its root when what had it is gone, until focus moves on", async () => {
    const page = await loadingPage();
    page.get("inside").focus();
    page.set(true);
    await expect.poll(() => document.activeElement).toBe(page.root());
    await page.rerender({ gone: true });
    page.set(false);
    await expect.poll(() => page.part("content")?.inert).toBe(false);
    expect(document.activeElement).toBe(page.root());
    page.get("outside").focus();
    expect(page.root().hasAttribute("tabindex")).toBe(false);
  });

  it("leaves focus that was elsewhere, and is skipped by Tab", async () => {
    const page = await loadingPage();
    page.get("outside").focus();
    await page.veiled();
    expect(document.activeElement).toBe(page.get("outside"));
    expect(page.root().hasAttribute("tabindex")).toBe(false);
    await userEvent.keyboard("{Tab}");
    expect(document.activeElement).toBe(page.get("after"));
    page.set(false);
    await expect.poll(() => page.part("content")?.inert).toBe(false);
    expect(document.activeElement).toBe(page.get("after"));
  });

  it("warns in development when focus waits on a region without a name", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(silence);
    const page = await loadingPage({ named: false });
    page.get("inside").focus();
    page.set(true);
    await expect.poll(() => document.activeElement).toBe(page.root());
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("without a name"));
  });
});

describe("LoadingOverlay inside another", () => {
  it("adds nothing while the one around it loads", async () => {
    const page = await loadingPage({ nested: true });
    await page.veiled();
    page.set(true, "inner");
    await expect.poll(() => "loading" in page.get("inner").dataset).toBe(true);
    await expect.poll(() => page.veils()).toHaveLength(1);
    expect(page.veils()[0]?.parentElement).toBe(page.root());
    expect("veiled" in page.get("inner").dataset).toBe(false);
  });

  it("hands its veil to the one around it, and takes it back", async () => {
    const page = await loadingPage({ nested: true });
    page.set(true, "inner");
    await expect.poll(() => page.veils()[0]?.parentElement).toBe(page.get("inner"));
    page.set(true);
    await expect.poll(() => page.veils().map((veil) => veil.parentElement)).toEqual([page.root()]);
    page.set(false);
    await expect
      .poll(() => page.veils().map((veil) => veil.parentElement))
      .toEqual([page.get("inner")]);
  });
});

describe("LoadingOverlay and the layers opened from inside it", () => {
  it("closes a popup when loading starts", async () => {
    const page = await loadingPage({ layers: true });
    await userEvent.click(page.get("open-popup"));
    await expect
      .poll(() => document.querySelector('[data-ui="popover"]:popover-open'))
      .not.toBeNull();
    page.set(true);
    await expect.poll(() => document.querySelector('[data-ui="popover"]:popover-open')).toBeNull();
    expect(page.part("content")?.inert).toBe(true);
  });

  it("leaves a modal in use, with its focus, and closes on its content when the modal has gone", async () => {
    const page = await loadingPage({ layers: true });
    await userEvent.click(page.get("open-dialog"));
    await expect
      .poll(() => document.querySelector(':popover-open > [data-ui="dialog"]'))
      .not.toBeNull();
    page.get("in-dialog").focus();
    await page.veiled();
    expect(document.activeElement).toBe(page.get("in-dialog"));
    expect(page.get("in-dialog").closest("[inert]")).toBeNull();
    expect(page.get("inside").closest("[inert]")).not.toBeNull();
    await userEvent.click(page.get("in-dialog"));
    await userEvent.keyboard("{Escape}");
    await expect
      .poll(() => document.querySelector(':popover-open > [data-ui="dialog"]'))
      .toBeNull();
    await expect.poll(() => page.part("content")?.inert).toBe(true);
    page.set(false);
    await expect.poll(() => page.part("content")?.inert).toBe(false);
    expect(page.get("inside").closest("[inert]")).toBeNull();
  });
});
