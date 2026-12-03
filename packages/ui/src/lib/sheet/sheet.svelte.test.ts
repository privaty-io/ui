import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup } from "vitest-browser-svelte";
import { page as browser, userEvent } from "vitest/browser";
import { pointerAway, silence } from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import { sheetPage } from "./sheet.fixture.js";

type Changed = (open: boolean, detail: { reason: string }) => void;

afterEach(async () => {
  vi.restoreAllMocks();
  cleanup();
  await browser.viewport(1000, 700);
  await pointerAway();
});

describe("Sheet, the surface", () => {
  it("is a named modal dialog over an inert page", async () => {
    const page = await sheetPage();
    const surface = page.surface();
    expect(surface.getAttribute("role")).toBe("dialog");
    expect(surface.getAttribute("aria-modal")).toBe("true");
    expect(surface.getAttribute("aria-labelledby")).toBe(page.get("title").id);
    expect(page.get("trigger").closest("[inert]")).not.toBeNull();
    expect(getComputedStyle(document.documentElement).overflowY).toBe("hidden");
    expect(page.get("close").getAttribute("aria-label")).toBe("Close");
    expect(page.get("handle").getAttribute("aria-hidden")).toBe("true");
    expect(page.get("handle").tabIndex).toBe(-1);
  });

  it("warns in development when it has no name", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(silence);
    await sheetPage({ sheet: { title: undefined } });
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("Sheet: no name"));
    warn.mockClear();
    cleanup();
    await sheetPage({ sheet: { title: undefined, "aria-label": "Share" } });
    expect(warn).not.toHaveBeenCalled();
  });

  it("sits on the bottom edge, centered at its widest", async () => {
    const page = await sheetPage();
    const box = page.surface().getBoundingClientRect();
    expect([box.bottom, box.width]).toEqual([700, 640]);
    expect(box.left).toBe(180);
    expect(box.height).toBeLessThan(300);
    const style = getComputedStyle(page.surface());
    expect([style.borderTopLeftRadius, style.borderBottomLeftRadius]).not.toContain("");
    expect(style.borderBottomLeftRadius).toBe("0px");
    expect(style.borderTopLeftRadius).not.toBe("0px");
  });
});

describe("Sheet, its size", () => {
  it("is as wide as a narrow viewport", async () => {
    await browser.viewport(400, 700);
    const page = await sheetPage();
    const box = page.surface().getBoundingClientRect();
    expect([box.left, box.width, box.bottom]).toEqual([0, 400, 700]);
  });

  it("grows with its content up to a limit, and scrolls its body between what stays", async () => {
    const page = await sheetPage({ content: "long", footed: true });
    const box = page.surface().getBoundingClientRect();
    expect(box.height).toBe(700 * 0.85);
    const body = page.get("body");
    expect(body.scrollHeight).toBeGreaterThan(body.clientHeight);
    body.scrollTop = 500;
    expect(page.get("header").getBoundingClientRect().top).toBeGreaterThan(box.top);
    expect(page.get("footer").getBoundingClientRect().bottom).toBeLessThanOrEqual(box.bottom);
    expect(getComputedStyle(body).overscrollBehaviorY).toBe("contain");
  });
});

describe("Sheet, what closes it", () => {
  it("closes for each cause, with its reason", async () => {
    const onopenchange = vi.fn<Changed>();
    const page = await sheetPage({ sheet: { onopenchange } });
    await userEvent.keyboard("{Escape}");
    await page.again();
    await userEvent.click(page.get("backdrop"), { position: { x: 5, y: 5 } });
    await page.again();
    await userEvent.click(page.get("close"));
    await page.again();
    await userEvent.click(page.get("handle"));
    await page.again();
    await userEvent.click(page.get("first"));
    await expect.poll(() => page.state()).toBe("false");

    const closes = onopenchange.mock.calls.filter(([to]) => !to).map(([, detail]) => detail.reason);
    const expected = ["escape", "outside-press", "close-button", "close-button", "close-button"];
    expect(closes).toEqual(expected);
  });

  it("stays for Escape and the backdrop when they are off, and keeps its close button", async () => {
    const page = await sheetPage({ sheet: { closeOnEscape: false, closeOnOutsidePress: false } });
    await userEvent.keyboard("{Escape}");
    await userEvent.click(page.get("backdrop"), { position: { x: 5, y: 5 } });
    expect(page.state()).toBe("true");
    await userEvent.click(page.get("close"));
    await expect.poll(() => page.state()).toBe("false");
  });

  it("stays when the binding refuses, and says nothing of it", async () => {
    const onopenchange = vi.fn<Changed>();
    const page = await sheetPage({ refuse: true, sheet: { onopenchange } });
    await userEvent.keyboard("{Escape}");
    await userEvent.click(page.get("close"));
    expect(page.state()).toBe("true");
    expect(onopenchange.mock.calls.filter(([to]) => !to)).toHaveLength(0);
  });

  it("opens and closes through the prop without a report", async () => {
    const onopenchange = vi.fn<Changed>();
    const page = await sheetPage({ sheet: { onopenchange } });
    page.set(false);
    await expect.poll(() => page.there()).toBe(false);
    page.set(true);
    await expect.poll(() => page.there()).toBe(true);
    expect(onopenchange.mock.calls).toHaveLength(1);
  });
});

function field(): HTMLElement | null {
  return document.querySelector('[data-test="field"]');
}

describe("Sheet, focus", () => {
  it("starts on the first control of the content, not on the close button before it", async () => {
    const page = await sheetPage();
    expect(document.activeElement).toBe(page.get("first"));
    const order = page.get("title").compareDocumentPosition(page.get("close"));
    expect(order & Node.DOCUMENT_POSITION_FOLLOWING).toBeGreaterThan(0);
    const after = page.get("close").compareDocumentPosition(page.get("first"));
    expect(after & Node.DOCUMENT_POSITION_FOLLOWING).toBeGreaterThan(0);
  });

  it("starts on the surface when a text field would be first, so no keyboard comes up", async () => {
    const page = await sheetPage({ content: "field" });
    expect(document.activeElement).toBe(page.surface());
  });

  it("goes to a text field that is asked for", async () => {
    const page = await sheetPage({ content: "field", sheet: { initialFocus: field } });
    expect(document.activeElement).toBe(page.get("field"));
  });

  it("cycles inside, and returns to the trigger when the sheet has gone", async () => {
    const page = await sheetPage();
    await userEvent.keyboard("{Tab}");
    expect(document.activeElement).toBe(page.get("close"));
    await userEvent.keyboard("{Tab}");
    expect(document.activeElement).toBe(page.get("first"));
    await userEvent.keyboard("{Escape}");
    await expect.poll(() => document.activeElement).toBe(page.get("trigger"));
  });
});
