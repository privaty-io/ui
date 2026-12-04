import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup } from "vitest-browser-svelte";
import { userEvent } from "vitest/browser";
import { pointerAway } from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import { press, selectPage, type Opened } from "./select.fixture.js";

afterEach(async () => {
  cleanup();
  await pointerAway();
});

describe("Select, Tab on the way out", () => {
  it.for([
    ["{Tab}", "after"],
    ["{Shift>}{Tab}{/Shift}", "before"],
  ] as const)("'%s' chooses the active row, closes, and moves on", async ([keys, landed]) => {
    const onopenchange = vi.fn<Opened>();
    const page = await selectPage({ select: { onopenchange } });
    page.trigger.focus();
    await press("{Enter}");
    await press("{ArrowDown}");
    await press(keys);
    await expect.poll(() => page.isOpen()).toBe(false);
    expect(page.value()).toBe('"Apricot"');
    expect(document.activeElement).toBe(page.get(landed));
    expect(onopenchange).toHaveBeenLastCalledWith(false, { reason: "select" });
  });

  it("closes without choosing where the active row cannot be chosen", async () => {
    const page = await selectPage({ select: { options: [] } });
    page.trigger.focus();
    await press("{Enter}");
    await expect.poll(() => page.isOpen()).toBe(true);
    await press("{Tab}");
    await expect.poll(() => page.isOpen()).toBe(false);
    expect(page.value()).toBe("null");
    expect(document.activeElement).toBe(page.get("after"));
  });

  it("just moves on from a closed select", async () => {
    const page = await selectPage({ initial: "Banana" });
    page.trigger.focus();
    await press("{Tab}");
    expect(document.activeElement).toBe(page.get("after"));
    expect(page.value()).toBe('"Banana"');
  });
});

async function withFooter() {
  const page = await selectPage({ footer: true });
  page.trigger.focus();
  await press("{Enter}");
  await expect.poll(() => page.isOpen()).toBe(true);
  await press("{ArrowDown}");
  return page;
}

describe("Select with a footer, and Tab", () => {
  it("goes from the trigger into the footer, without choosing and without closing", async () => {
    const page = await withFooter();
    await press("{Tab}");
    expect(document.activeElement).toBe(page.get("create"));
    expect(page.isOpen()).toBe(true);
    expect(page.value()).toBe("null");
    await press("{Enter}");
    expect(page.state()).toContain(" 1");
    await press("{Tab}");
    expect(document.activeElement).toBe(page.get("done"));
  });

  it("closes past the footer's last control, and moves on", async () => {
    const page = await withFooter();
    await press("{Tab}{Tab}{Tab}");
    await expect.poll(() => page.isOpen()).toBe(false);
    expect(document.activeElement).toBe(page.get("after"));
    expect(page.value()).toBe("null");
  });

  it("goes back from the footer's first control to the trigger, where the keys still work", async () => {
    const page = await withFooter();
    await press("{Tab}");
    await press("{Shift>}{Tab}{/Shift}");
    expect(document.activeElement).toBe(page.trigger);
    expect(page.isOpen()).toBe(true);
    await press("{ArrowDown}{Enter}");
    await expect.poll(() => page.isOpen()).toBe(false);
    expect(page.value()).toBe('"Banana"');
  });

  it("chooses and moves back for Shift+Tab on the trigger, as without a footer", async () => {
    const page = await withFooter();
    await press("{Shift>}{Tab}{/Shift}");
    await expect.poll(() => page.isOpen()).toBe(false);
    expect(page.value()).toBe('"Apricot"');
    expect(document.activeElement).toBe(page.get("before"));
  });
});

describe("Select with a footer, closing from it", () => {
  it("closes for what the footer is handed, and gives focus back", async () => {
    const onopenchange = vi.fn<Opened>();
    const page = await selectPage({ footer: true, select: { onopenchange } });
    await page.open();
    await userEvent.click(page.get("done"));
    await expect.poll(() => page.isOpen()).toBe(false);
    expect(onopenchange).toHaveBeenLastCalledWith(false, { reason: "close-button" });
    await expect.poll(() => document.activeElement).toBe(page.trigger);
  });
});
