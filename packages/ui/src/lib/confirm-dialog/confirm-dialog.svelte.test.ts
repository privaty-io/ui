import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup } from "vitest-browser-svelte";
import { userEvent } from "vitest/browser";
import { pointerAway, silence } from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import { confirmPage } from "./confirm-dialog.fixture.js";

type Changed = (open: boolean, detail: { reason: string }) => void;

afterEach(async () => {
  vi.restoreAllMocks();
  cleanup();
  await pointerAway();
});

describe("ConfirmDialog, what it shows", () => {
  it("is an alert dialog with the question, what will happen, and two actions", async () => {
    const page = await confirmPage({ listed: true });
    const surface = page.surface();
    expect(surface?.getAttribute("role")).toBe("alertdialog");
    expect(surface?.getAttribute("aria-modal")).toBe("true");
    expect(surface?.getAttribute("aria-labelledby")).toBe(page.get("title").id);
    expect(surface?.getAttribute("aria-describedby")).toBe(page.get("description").id);
    expect(page.get("title").textContent.trim()).toBe("Delete supplier?");
    expect(page.get("body").contains(page.get("list"))).toBe(true);
    expect(page.get("cancel").textContent.trim()).toBe("Cancel");
    expect(page.get("confirm").textContent.trim()).toBe("Confirm");
    expect(document.querySelector('[data-ui="dialog.close"]')).toBeNull();
    // Cancel comes first in the page, and nothing turns the row around when it wraps.
    const order = page.get("cancel").compareDocumentPosition(page.get("confirm"));
    expect(order & Node.DOCUMENT_POSITION_FOLLOWING).toBeGreaterThan(0);
    expect(getComputedStyle(page.get("footer")).flexDirection).toBe("row");
    expect([surface?.dataset.size, surface?.dataset.tone]).toEqual(["sm", "neutral"]);
  });

  it("takes its labels and its tone, and has no body without content", async () => {
    const labels = { confirmLabel: "Delete supplier", cancelLabel: "Keep", tone: "critical" };
    const page = await confirmPage({ dialog: { ...labels, tone: "critical" } });
    expect(page.get("confirm").textContent.trim()).toBe("Delete supplier");
    expect(page.get("cancel").textContent.trim()).toBe("Keep");
    expect(page.get("confirm").dataset.tone).toBe("critical");
    expect(page.get("confirm").dataset.variant).toBe("primary");
    expect(page.surface()?.dataset.tone).toBe("critical");
    expect(document.querySelector('[data-ui="dialog.body"]')).toBeNull();
  });

  it("warns about a critical one that does not say what will happen", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(silence);
    await confirmPage({ dialog: { tone: "critical", description: undefined } });
    expect(warn.mock.calls.flat().join(" ")).toContain("critical without a description");
  });
});

describe("ConfirmDialog, focus", () => {
  it("starts on cancel, cycles through the actions, and returns to its trigger", async () => {
    const page = await confirmPage();
    expect(document.activeElement).toBe(page.get("cancel"));
    await userEvent.keyboard("{Tab}");
    expect(document.activeElement).toBe(page.get("confirm"));
    await userEvent.keyboard("{Tab}");
    expect(document.activeElement).toBe(page.get("cancel"));
    await userEvent.keyboard("{Enter}");
    await expect.poll(() => page.state()).toBe("false 0 1");
    await expect.poll(() => document.activeElement).toBe(page.get("trigger"));
  });

  it("goes to what is around the trigger and takes focus, when the trigger is gone", async () => {
    const page = await confirmPage();
    await page.rerender({ triggered: false });
    await expect.poll(() => page.surface()).toBeNull();
    await expect.poll(() => document.activeElement).toBe(page.get("row"));
  });
});

describe("ConfirmDialog, cancelling", () => {
  it("cancels for the cancel action and Escape, with their reasons, and not for the backdrop", async () => {
    const onopenchange = vi.fn<Changed>();
    const page = await confirmPage({ dialog: { onopenchange } });
    await userEvent.click(page.get("backdrop"), { position: { x: 5, y: 5 } });
    expect(page.state()).toBe("true 0 0");
    await userEvent.keyboard("{Escape}");
    await expect.poll(() => page.state()).toBe("false 0 1");
    await expect.poll(() => page.surface()).toBeNull();
    await userEvent.click(page.get("trigger"));
    await userEvent.click(page.get("cancel"));
    await expect.poll(() => page.state()).toBe("false 0 2");
    const closes = onopenchange.mock.calls.filter(([to]) => !to).map(([, detail]) => detail.reason);
    expect(closes).toEqual(["escape", "close-button"]);
  });

  it("cancels for the backdrop when that is on, and calls nothing when closed from outside", async () => {
    const page = await confirmPage({ dialog: { closeOnOutsidePress: true } });
    await userEvent.click(page.get("backdrop"), { position: { x: 5, y: 5 } });
    await expect.poll(() => page.state()).toBe("false 0 1");
    await expect.poll(() => page.surface()).toBeNull();
    page.set(true);
    await expect.poll(() => page.surface()?.closest(":popover-open")).toBeTruthy();
    page.set(false);
    await expect.poll(() => page.surface()).toBeNull();
    expect(page.state()).toBe("false 0 1");
  });
});
