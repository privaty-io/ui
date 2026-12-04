import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup } from "vitest-browser-svelte";
import { pointerAway } from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import { named, press, selectPage, type Opened } from "./select.fixture.js";

afterEach(async () => {
  cleanup();
  await pointerAway();
});

const withDisabled = [
  "Apple",
  { value: "Apricot", label: "Apricot", disabled: true },
  "Banana",
  "Blueberry",
  "Cherry",
];

async function opened(initial: string | null = null, options: unknown[] = withDisabled) {
  const page = await selectPage({ initial, select: { options: options as string[] } });
  page.trigger.focus();
  await press("{Enter}");
  await expect.poll(() => page.isOpen()).toBe(true);
  return page;
}

describe("Select, keys on the closed trigger", () => {
  it.for([
    ["{Enter}", "Banana"],
    [" ", "Banana"],
    ["{ArrowDown}", "Banana"],
    ["{Alt>}{ArrowDown}{/Alt}", "Banana"],
    ["{ArrowUp}", "Apple"],
    ["{Home}", "Apple"],
    ["{End}", "Cherry"],
    ["c", "Cherry"],
  ] as const)("'%s' opens, with %s active", async ([keys, active]) => {
    const page = await selectPage({ initial: "Banana" });
    page.trigger.focus();
    await press(keys);
    await expect.poll(() => page.active()).toBe(active);
    expect(page.isOpen()).toBe(true);
    expect(document.activeElement).toBe(page.trigger);
    expect(page.value()).toBe('"Banana"');
    expect("keyboard" in (page.part("select.listbox")?.dataset ?? {})).toBe(true);
  });

  it("starts on the first enabled option when nothing is chosen", async () => {
    const page = await selectPage({
      select: { options: [{ value: "x", label: "Off", disabled: true }, "One", "Two"] },
    });
    page.trigger.focus();
    await press("{Enter}");
    await expect.poll(() => page.active()).toBe("One");
  });

  it("leaves a key with Ctrl or Meta alone", async () => {
    const page = await selectPage();
    page.trigger.focus();
    await press("{Control>}a{/Control}");
    expect(page.isOpen()).toBe(false);
  });

  it("calls the consumer's own handler too", async () => {
    const onkeydown = vi.fn<(event: Event) => void>();
    const onclick = vi.fn<(event: Event) => void>();
    const page = await selectPage({ select: { onkeydown, onclick } });
    page.trigger.focus();
    await press("{ArrowDown}");
    await expect.poll(() => page.isOpen()).toBe(true);
    expect(onkeydown).toHaveBeenCalledOnce();
    page.trigger.click();
    expect(onclick).toHaveBeenCalledOnce();
  });
});

describe("Select, keys while the list is open", () => {
  it("moves with the arrows, past what is disabled, and stops at the ends", async () => {
    const page = await opened();
    const steps = ["{ArrowDown}", "{ArrowUp}", "{ArrowUp}", "{End}", "{ArrowDown}", "{Home}"];
    const landed: (string | undefined)[] = [];
    await steps.reduce(async (before, key) => {
      await before;
      await press(key);
      landed.push(page.active());
    }, Promise.resolve());
    expect(landed).toEqual(["Banana", "Apple", "Apple", "Cherry", "Cherry", "Apple"]);
    expect(document.activeElement).toBe(page.trigger);
  });

  it("names the active row to the trigger", async () => {
    const page = await opened("Banana");
    expect(named(page.trigger, "aria-activedescendant")).toBe(page.row("Banana"));
    await press("{ArrowDown}");
    expect(named(page.trigger, "aria-activedescendant")).toBe(page.row("Blueberry"));
  });

  it("moves ten at a time with the page keys", async () => {
    const many = Array.from({ length: 30 }, (_, index) => `Item ${index + 1}`);
    const page = await opened(null, many);
    await press("{PageDown}");
    expect(page.active()).toBe("Item 11");
    await press("{PageDown}{PageDown}{PageDown}");
    expect(page.active()).toBe("Item 30");
    await press("{PageUp}");
    expect(page.active()).toBe("Item 20");
  });
});

describe("Select, keys that choose and close", () => {
  it.for([
    ["{Enter}", "Banana"],
    [" ", "Banana"],
    ["{Alt>}{ArrowUp}{/Alt}", "Banana"],
  ] as const)("'%s' chooses the active row and closes", async ([keys, chosen]) => {
    const page = await opened();
    await press("{ArrowDown}");
    await press(keys);
    await expect.poll(() => page.isOpen()).toBe(false);
    expect(page.value()).toBe(JSON.stringify(chosen));
    expect(document.activeElement).toBe(page.trigger);
  });

  it("closes for Escape, and changes nothing", async () => {
    const onopenchange = vi.fn<Opened>();
    const page = await selectPage({ initial: "Apple", select: { onopenchange } });
    page.trigger.focus();
    await press("{Enter}");
    await press("{ArrowDown}{ArrowDown}");
    await press("{Escape}");
    await expect.poll(() => page.isOpen()).toBe(false);
    expect(page.value()).toBe('"Apple"');
    expect(onopenchange).toHaveBeenLastCalledWith(false, { reason: "escape" });
    expect(document.activeElement).toBe(page.trigger);
  });
});

describe("Select, typing ahead", () => {
  it("goes to the first option that starts with what was typed", async () => {
    const page = await opened(null, ["Apple", "Banana", "Blackberry", "Blueberry"]);
    await press("bl");
    expect(page.active()).toBe("Blackberry");
    await press("u");
    expect(page.active()).toBe("Blueberry");
    expect(page.isOpen()).toBe(true);
    expect(page.value()).toBe("null");
  });

  it("goes on to the next for one character typed again", async () => {
    const page = await opened(null, ["Apple", "Apricot", "Banana", "Avocado"]);
    await press("a");
    expect(page.active()).toBe("Apricot");
    await press("a");
    expect(page.active()).toBe("Avocado");
    await press("a");
    expect(page.active()).toBe("Apple");
  });

  it("takes a space as part of what is typed, and does not choose with it", async () => {
    const page = await opened(null, ["Newark", "New York", "New Zealand"]);
    await press("new z");
    expect(page.active()).toBe("New Zealand");
    expect(page.isOpen()).toBe(true);
    expect(page.value()).toBe("null");
  });
});
