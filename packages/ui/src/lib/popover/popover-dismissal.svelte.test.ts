import { afterEach, describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { pointerAway } from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import { popoverPage } from "./popover.fixture.js";

type Changed = (open: boolean, detail: { reason: string }) => void;

function swallowEscape(event: KeyboardEvent): void {
  if (event.key === "Escape") event.preventDefault();
}

afterEach(async () => {
  vi.restoreAllMocks();
  await pointerAway();
});

describe("Popover and what closes it", () => {
  it("reports each cause with its reason", async () => {
    const onopenchange = vi.fn<Changed>();
    const page = await popoverPage({ popover: { onopenchange } });
    const open = async (): Promise<void> => {
      await userEvent.click(page.get("trigger"));
      await expect.poll(() => page.panels()).toHaveLength(1);
    };
    const closed = async (): Promise<void> => {
      await expect.poll(() => page.state()).toBe("false false");
    };

    await open();
    await userEvent.click(page.get("trigger"));
    await closed();
    await open();
    await userEvent.keyboard("{Escape}");
    await closed();
    await open();
    await userEvent.click(page.get("before"));
    await closed();
    await open();
    await userEvent.click(page.get("done"));
    await closed();
    await open();
    page.get("after").focus();
    await closed();

    const reasons = onopenchange.mock.calls.map(([to, detail]) => [to, detail.reason]);
    expect(reasons.filter(([to]) => to === true)).toHaveLength(5);
    expect(reasons.filter(([to]) => to === false).map(([, reason]) => reason)).toEqual([
      "trigger",
      "escape",
      "outside-press",
      "close-button",
      "focus-out",
    ]);
  });
});

describe("Popover and presses, keys and a trigger that goes", () => {
  it.for([
    ["closeOnEscape", "escape"],
    ["closeOnOutsidePress", "press"],
    ["closeOnFocusOut", "focus"],
  ] as const)("stays open with %s off", async ([prop, cause]) => {
    const page = await popoverPage({ popover: { [prop]: false, closeOnFocusOut: false } });
    await userEvent.click(page.get("trigger"));
    if (cause === "escape") await userEvent.keyboard("{Escape}");
    if (cause === "press") await userEvent.click(page.get("after"));
    if (cause === "focus") page.get("after").focus();
    expect(page.panels()).toHaveLength(1);
    expect(page.state()).toBe("true false");
  });

  it("lets a press outside reach what was pressed", async () => {
    const page = await popoverPage();
    const pressed = vi.fn();
    page.get("after").addEventListener("click", () => {
      pressed();
    });
    await userEvent.click(page.get("trigger"));
    await userEvent.click(page.get("after"));
    expect(pressed).toHaveBeenCalledTimes(1);
    await expect.poll(() => page.panels()).toHaveLength(0);
  });

  it("does not close for a press that starts inside and ends outside", async () => {
    const page = await popoverPage();
    await userEvent.click(page.get("trigger"));
    await userEvent.dragAndDrop(page.get("first"), page.get("after"));
    expect(page.panels()).toHaveLength(1);
  });
});

describe("Popover, Escape that is used inside, and a trigger that goes", () => {
  it("leaves Escape to a control inside that uses it", async () => {
    const page = await popoverPage();
    await userEvent.click(page.get("trigger"));
    const first = page.get("first");
    first.addEventListener("keydown", swallowEscape);
    first.focus();
    await userEvent.keyboard("{Escape}");
    expect(page.panels()).toHaveLength(1);
    first.removeEventListener("keydown", swallowEscape);
    await userEvent.keyboard("{Escape}");
    await expect.poll(() => page.panels()).toHaveLength(0);
  });

  it("closes when its trigger leaves the page", async () => {
    const page = await popoverPage();
    await userEvent.click(page.get("trigger"));
    await page.rerender({ triggered: false });
    await expect.poll(() => page.state()).toBe("false false");
  });
});

describe("Popovers in and beside each other", () => {
  it("closes one level with Escape, and keeps the outer one for a press in the inner", async () => {
    const page = await popoverPage({ nested: true });
    await userEvent.click(page.get("trigger"));
    await userEvent.click(page.get("inner-trigger"));
    expect(page.panels()).toHaveLength(2);
    await userEvent.click(page.get("inner-button"));
    expect(page.state()).toBe("true true");

    await userEvent.keyboard("{Escape}");
    await expect.poll(() => page.state()).toBe("true false");
    expect(document.activeElement).toBe(page.get("inner-trigger"));
    await userEvent.keyboard("{Escape}");
    await expect.poll(() => page.state()).toBe("false false");
  });

  it("closes both for a press outside both, and the inner one alone for a press in the outer", async () => {
    const page = await popoverPage({ nested: true });
    await userEvent.click(page.get("trigger"));
    await userEvent.click(page.get("inner-trigger"));
    await userEvent.click(page.get("first"));
    await expect.poll(() => page.state()).toBe("true false");
    await userEvent.click(page.get("inner-trigger"));
    await userEvent.click(page.get("before"));
    await expect.poll(() => page.state()).toBe("false false");
  });

  it("closes the one that is open when another opens, by a press and from script", async () => {
    const page = await popoverPage({ other: true });
    await userEvent.click(page.get("trigger"));
    await userEvent.click(page.get("other-trigger"));
    await expect.poll(() => page.state()).toBe("false false");
    expect(page.find("other-content")).not.toBeNull();

    page.set(true);
    await expect.poll(() => page.state()).toBe("true false");
    await expect.poll(() => page.find("other-content")).toBeNull();
  });
});
