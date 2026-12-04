import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup } from "vitest-browser-svelte";
import { userEvent } from "vitest/browser";
import { byId, pointerAway } from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import { multiPage, type Opened, press } from "./multi-select.fixture.js";

afterEach(async () => {
  vi.restoreAllMocks();
  cleanup();
  await pointerAway();
});

// The keys are the select's, and tested with it. These are the ones that do something else
// where several can be chosen.

describe("MultiSelect, the keys that choose", () => {
  it("opens on the first of the chosen in the order of the list", async () => {
    const page = await multiPage({ initial: ["Cherry", "Apricot"] });
    page.trigger.focus();
    await press("{Enter}");
    await expect.poll(() => page.active()).toBe("Apricot");
  });

  it("chooses and gives up with Enter and Space, where the highlight stays", async () => {
    const page = await multiPage();
    page.trigger.focus();
    await press("{ArrowDown}");
    await expect.poll(() => page.active()).toBe("Apple");
    await press("{ArrowDown}{Enter}");
    expect(page.value()).toBe('["Apricot"]');
    await press("{ArrowDown} ");
    expect(page.value()).toBe('["Apricot","Banana"]');
    await press("{Enter}");
    expect(page.value()).toBe('["Apricot"]');
    expect(page.active()).toBe("Banana");
    expect(page.isOpen()).toBe(true);
  });
});

describe("MultiSelect, the keys that only close", () => {
  it.for([
    ["{Tab}", "focus-out", "after"],
    ["{Shift>}{Tab}{/Shift}", "focus-out", "before"],
    ["{Alt>}{ArrowUp}{/Alt}", "trigger", null],
    ["{Escape}", "escape", null],
  ] as const)(
    "only closes for %s, with nothing chosen on the way",
    async ([keys, reason, next]) => {
      const onopenchange = vi.fn<Opened>();
      const page = await multiPage({ initial: ["Cherry"], select: { onopenchange } });
      page.trigger.focus();
      await press("{ArrowDown}{ArrowUp}");
      await expect.poll(() => page.active()).toBe("Blueberry");
      await press(keys);
      await expect.poll(() => page.isOpen()).toBe(false);
      expect(page.value()).toBe('["Cherry"]');
      expect(onopenchange).toHaveBeenLastCalledWith(false, { reason });
      expect(document.activeElement).toBe(next === null ? page.trigger : page.get(next));
    },
  );

  it("goes into a footer with Tab, without closing", async () => {
    const page = await multiPage({ footer: true });
    page.trigger.focus();
    await press("{Enter}");
    await expect.poll(() => page.isOpen()).toBe(true);
    await press("{Tab}");
    expect(document.activeElement).toBe(page.get("all"));
    await press("{Enter}");
    expect(page.value()).toBe('["Apple","Apricot","Banana","Blueberry","Cherry"]');
    expect(page.isOpen()).toBe(true);
  });
});

describe("MultiSelect, Backspace", () => {
  it("takes the last tag away on the closed trigger, one after the other", async () => {
    const page = await multiPage({ initial: ["Apple", "Kiwi", "Cherry", "Banana"] });
    page.trigger.focus();
    await press("{Backspace}");
    expect(page.value()).toBe('["Apple","Kiwi","Cherry"]');
    await press("{Delete}");
    expect(page.value()).toBe('["Apple","Kiwi","Cherry"]');
    await press("{Backspace}{Backspace}{Backspace}");
    // What has no tag is not what Backspace takes.
    expect(page.value()).toBe('["Kiwi"]');
    expect(page.isOpen()).toBe(false);
  });

  it("leaves the tags alone while read-only", async () => {
    const page = await multiPage({ initial: ["Apple"], select: { readonly: true } });
    page.trigger.focus();
    await press("{Backspace}");
    expect(page.value()).toBe('["Apple"]');
  });

  it("edits the search text and no tag, and the text stays while options are chosen", async () => {
    const page = await multiPage({ initial: ["Cherry"], select: { searchable: true } });
    await page.open();
    await press("ap");
    await expect.poll(() => page.rows().length).toBe(2);
    await press("{Enter}");
    expect(page.value()).toBe('["Cherry","Apple"]');
    expect(page.state()).toBe('true "ap"');
    await press("{Backspace}");
    expect(page.state()).toBe('true "a"');
    expect(page.value()).toBe('["Cherry","Apple"]');
    await press("{Escape}{Escape}");
    await expect.poll(() => page.state()).toBe('false ""');
  });
});

describe("MultiSelect, what it says of itself", () => {
  it("is a combobox whose list takes several, with every row saying whether it is chosen", async () => {
    const page = await multiPage({ initial: ["Banana"] });
    expect(page.trigger.role).toBe("combobox");
    expect(page.trigger.getAttribute("aria-haspopup")).toBe("listbox");
    await page.open();
    const list = byId(page.trigger.getAttribute("aria-controls"));
    expect(list?.role).toBe("listbox");
    expect(list?.ariaMultiSelectable).toBe("true");
    expect(page.rows().map((row) => row.ariaSelected)).toEqual([
      "false",
      "false",
      "true",
      "false",
      "false",
    ]);
    expect(byId(page.trigger.getAttribute("aria-activedescendant"))).toBe(page.row("Banana"));
  });

  it("names a trigger that opens a search by its label and by all that is chosen", async () => {
    const page = await multiPage({
      initial: ["Banana", "Apple"],
      select: { searchable: true, required: true },
    });
    expect(page.trigger.hasAttribute("role")).toBe(false);
    expect(page.trigger.getAttribute("aria-haspopup")).toBe("dialog");
    const ids = page.trigger.getAttribute("aria-labelledby")?.split(" ") ?? [];
    const name = ids.map((id) => byId(id)?.textContent.trim() ?? "");
    // The label, with its marker and what the marker stands for.
    expect(name[0]).toMatch(/^Fruit.*required$/su);
    expect(name[1]).toBe("Banana, Apple");
  });

  it("marks its tags up as a list that the label names", async () => {
    const page = await multiPage({ initial: ["Banana", "Apple"] });
    const list = page.part("multi-select.tags");
    expect(list?.role).toBe("list");
    expect(byId(list?.getAttribute("aria-labelledby"))?.textContent.trim()).toBe("Fruit");
    expect(list?.querySelectorAll('[role="listitem"]')).toHaveLength(2);
    await userEvent.click(page.remover("Banana"));
    expect(list?.querySelectorAll('[role="listitem"]')).toHaveLength(1);
  });
});
