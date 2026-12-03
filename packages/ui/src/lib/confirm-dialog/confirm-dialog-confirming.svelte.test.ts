import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup } from "vitest-browser-svelte";
import { userEvent } from "vitest/browser";
import { pointerAway } from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import { confirmPage } from "./confirm-dialog.fixture.js";

type Changed = (open: boolean, detail: { reason: string }) => void;

function busy(element: HTMLElement | null): boolean {
  return element !== null && "loading" in element.dataset;
}

afterEach(async () => {
  vi.restoreAllMocks();
  cleanup();
  await pointerAway();
});

describe("ConfirmDialog, confirming", () => {
  it("closes when the handler returns, and reports select", async () => {
    const onopenchange = vi.fn<Changed>();
    const page = await confirmPage({ dialog: { onopenchange } });
    await userEvent.click(page.get("confirm"));
    await expect.poll(() => page.state()).toBe("false 1 0");
    expect(onopenchange).toHaveBeenLastCalledWith(false, { reason: "select" });
    await expect.poll(() => document.activeElement).toBe(page.get("trigger"));
  });

  it("stays open when the handler returns false", async () => {
    const page = await confirmPage({ answer: "false" });
    await userEvent.click(page.get("confirm"));
    expect(page.state()).toBe("true 1 0");
    expect(busy(page.get("confirm"))).toBe(false);
  });

  it("is busy while a promise is pending: nothing dismisses it and nothing confirms twice", async () => {
    const page = await confirmPage({ answer: "promise", dialog: { closeOnOutsidePress: true } });
    await userEvent.click(page.get("confirm"));
    await expect.poll(() => busy(page.get("confirm"))).toBe(true);
    expect(busy(page.surface())).toBe(true);
    expect(page.get("cancel").getAttribute("aria-disabled")).toBe("true");
    page.get("cancel").focus();
    expect(document.activeElement).toBe(page.get("cancel"));

    await userEvent.click(page.get("confirm"), { force: true });
    await userEvent.click(page.get("cancel"), { force: true });
    await userEvent.keyboard("{Escape}");
    await userEvent.click(page.get("backdrop"), { position: { x: 5, y: 5 } });
    expect(page.state()).toBe("true 1 0");

    page.finish("resolve");
    await expect.poll(() => page.state()).toBe("false 1 0");
  });
});

describe("ConfirmDialog, a confirmation that does not go through", () => {
  it("stays open when the promise resolves false, and can be tried again", async () => {
    const page = await confirmPage({ answer: "promise" });
    await userEvent.click(page.get("confirm"));
    page.finish("false");
    await expect.poll(() => busy(page.get("confirm"))).toBe(false);
    expect(page.state()).toBe("true 1 0");
    expect(page.get("cancel").hasAttribute("aria-disabled")).toBe(false);
    await userEvent.click(page.get("confirm"));
    await expect.poll(() => page.state()).toBe("true 2 0");
  });

  it("stays open when the promise rejects, and the rejection reaches the page", async () => {
    const reasons: unknown[] = [];
    const seen = (event: PromiseRejectionEvent): void => {
      event.preventDefault();
      reasons.push(event.reason);
    };
    window.addEventListener("unhandledrejection", seen);
    const page = await confirmPage({ answer: "promise" });
    await userEvent.click(page.get("confirm"));
    page.finish("reject");
    await expect.poll(() => reasons.map(String)).toEqual(["Error: Could not delete"]);
    window.removeEventListener("unhandledrejection", seen);
    expect(page.state()).toBe("true 1 0");
    expect(busy(page.get("confirm"))).toBe(false);
  });

  it("is busy for as long as loading says", async () => {
    const page = await confirmPage({ dialog: { loading: true } });
    expect(busy(page.get("confirm"))).toBe(true);
    await userEvent.keyboard("{Escape}");
    await userEvent.click(page.get("confirm"), { force: true });
    expect(page.state()).toBe("true 0 0");
  });
});

describe("ConfirmDialog, typing a phrase to confirm", () => {
  it("shows the phrase and a field named after it, and starts in the field", async () => {
    const page = await confirmPage({ dialog: { confirmPhrase: "Acme" } });
    expect(page.get("phrase-text").textContent).toBe("Acme");
    expect(page.get("phrase").contains(page.field())).toBe(true);
    expect(page.field().labels?.[0]?.textContent.trim()).toBe("Type Acme to confirm");
    expect(document.activeElement).toBe(page.field());
    expect(page.field().autocomplete).toBe("off");
    expect(page.field().spellcheck).toBe(false);
  });

  it("keeps the confirm action back until the text is the phrase, and shows no error", async () => {
    const page = await confirmPage({ dialog: { confirmPhrase: "Acme Corp" } });
    const confirm = page.get("confirm");
    expect(confirm.getAttribute("aria-disabled")).toBe("true");
    await userEvent.click(confirm, { force: true });
    await userEvent.fill(page.field(), "acme corp");
    await userEvent.keyboard("{Enter}");
    expect(confirm.getAttribute("aria-disabled")).toBe("true");
    expect(page.field().getAttribute("aria-invalid")).toBeNull();
    expect(page.state()).toBe("true 0 0");
    confirm.focus();
    expect(document.activeElement).toBe(confirm);

    await userEvent.fill(page.field(), "  Acme Corp ");
    expect(confirm.hasAttribute("aria-disabled")).toBe(false);
    await userEvent.keyboard("{Enter}");
    await expect.poll(() => page.state()).toBe("false 1 0");
  });
});

describe("ConfirmDialog, the phrase over time", () => {
  it("is empty each time it opens, follows a phrase that changes, and ignores an empty one", async () => {
    const page = await confirmPage({ dialog: { confirmPhrase: "Acme" } });
    await userEvent.fill(page.field(), "Acme");
    await page.rerender({ dialog: { confirmPhrase: "Globex" } });
    expect(page.get("confirm").getAttribute("aria-disabled")).toBe("true");
    await userEvent.keyboard("{Escape}");
    await expect.poll(() => page.surface()).toBeNull();
    await userEvent.click(page.get("trigger"));
    expect(page.field().value).toBe("");

    await page.rerender({ dialog: { confirmPhrase: "" } });
    expect(page.surface()?.querySelector("input")).toBeNull();
    expect(page.get("confirm").hasAttribute("aria-disabled")).toBe(false);
  });

  it("cannot be typed into while it is confirming", async () => {
    const page = await confirmPage({ answer: "promise", dialog: { confirmPhrase: "Acme" } });
    await userEvent.fill(page.field(), "Acme");
    await userEvent.click(page.get("confirm"));
    await expect.poll(() => page.field().readOnly).toBe(true);
    page.finish("resolve");
    await expect.poll(() => page.state()).toBe("false 1 0");
  });
});
