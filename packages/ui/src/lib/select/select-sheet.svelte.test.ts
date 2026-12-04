import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup } from "vitest-browser-svelte";
import { page as browser, userEvent } from "vitest/browser";
import { pointerAway, px } from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import {
  named,
  press,
  selectPage,
  type PageProps,
  type Changed,
  type Opened,
} from "./select.fixture.js";

afterEach(async () => {
  cleanup();
  await browser.viewport(1000, 700);
  await pointerAway();
});

async function sheet(props: PageProps = {}) {
  const page = await selectPage({ ...props, select: { presentation: "sheet", ...props.select } });
  page.trigger.focus();
  await press("{Enter}");
  await expect.poll(() => page.isOpen()).toBe(true);
  return page;
}

describe("Select, which presentation its list opens in", () => {
  it.for([
    [320, "auto", "sheet"],
    [320, "popover", "popover"],
  ] as const)("at %i wide with %s: a %s", async ([width, presentation, expected]) => {
    await browser.viewport(width, 700);
    const page = await selectPage({ select: { presentation } });
    await page.open();
    expect(page.surface()?.dataset.presentation).toBe(expected);
    expect(page.surface()?.dataset.ui).toBe(expected === "sheet" ? "sheet" : "select.popup");
  });

  it("is a modal dialog with the sheet's parts, and the label as its heading", async () => {
    const page = await sheet();
    const surface = page.surface();
    expect(surface?.role).toBe("dialog");
    expect(surface?.ariaModal).toBe("true");
    expect(named(surface, "aria-labelledby")).toBe(page.part("sheet.title"));
    expect(page.part("sheet.title")?.textContent.trim()).toBe("Fruit");
    const parts = ["sheet.backdrop", "sheet.handle", "sheet.close", "sheet.body"];
    expect(parts.map((name) => page.part(name) !== null)).toEqual([true, true, true, true]);
    expect(page.part("sheet.body")?.contains(page.part("select.popup"))).toBe(true);
    expect(page.part("select.popup")?.contains(page.part("select.listbox"))).toBe(true);
  });
});

describe("Select as a sheet, the keyboard", () => {
  it("puts focus on the list, which names its active row itself", async () => {
    const page = await sheet({ initial: "Banana" });
    const list = page.part("select.listbox");
    expect(document.activeElement).toBe(list);
    expect(named(list, "aria-activedescendant")).toBe(page.row("Banana"));
    expect(page.trigger.hasAttribute("aria-activedescendant")).toBe(false);
    expect(named(list, "aria-labelledby")?.textContent.trim()).toBe("Fruit");
  });

  it("gives its rows the height a finger needs", async () => {
    const page = await sheet();
    const heights = page.rows().map((row) => row.getBoundingClientRect().height);
    const least = px(getComputedStyle(page.root).getPropertyValue("--ui-hit-target") || "44px");
    expect(Math.min(...heights)).toBeGreaterThanOrEqual(Math.max(least, 44));
  });

  it("moves, types ahead and chooses with the keys, and gives focus back", async () => {
    const page = await sheet();
    await press("{ArrowDown}");
    expect(page.active()).toBe("Apricot");
    await press("{End}");
    expect(page.active()).toBe("Cherry");
    await press("b");
    expect(page.active()).toBe("Banana");
    await press("{Enter}");
    await expect.poll(() => page.isOpen()).toBe(false);
    expect(page.value()).toBe('"Banana"');
    await expect.poll(() => document.activeElement).toBe(page.trigger);
  });

  it("chooses with Space as well", async () => {
    const page = await sheet();
    await press("{ArrowDown}");
    await press(" ");
    await expect.poll(() => page.isOpen()).toBe(false);
    expect(page.value()).toBe('"Apricot"');
  });
});

describe("Select as a sheet, staying in and getting out", () => {
  it("keeps Tab inside, and never chooses with it", async () => {
    const page = await sheet({ initial: "Banana", footer: true });
    await press("{ArrowDown}");
    const visited: (string | undefined)[] = [];
    await ["{Tab}", "{Tab}", "{Tab}", "{Tab}", "{Tab}"].reduce(async (before, key) => {
      await before;
      await press(key);
      const active = document.activeElement as HTMLElement | null;
      visited.push(active?.dataset.ui ?? active?.dataset.test);
    }, Promise.resolve());
    expect(visited).toEqual([
      "select.clear-action",
      "create",
      "done",
      "sheet.close",
      "select.listbox",
    ]);
    expect(page.isOpen()).toBe(true);
    expect(page.value()).toBe('"Banana"');
  });

  it.for([
    ["{Escape}", "escape"],
    ["close", "close-button"],
    ["backdrop", "outside-press"],
  ] as const)("closes for %s, and changes nothing", async ([how, reason]) => {
    const onopenchange = vi.fn<Opened>();
    const page = await sheet({ initial: "Apple", select: { onopenchange } });
    await press("{ArrowDown}");
    if (how === "close") await userEvent.click(page.part("sheet.close") ?? document.body);
    else if (how === "backdrop") {
      await userEvent.click(page.part("sheet.backdrop") ?? document.body, {
        position: { x: 10, y: 10 },
      });
    } else await press(how);
    await expect.poll(() => page.isOpen()).toBe(false);
    expect(onopenchange).toHaveBeenLastCalledWith(false, { reason });
    expect(page.value()).toBe('"Apple"');
    await expect.poll(() => document.activeElement).toBe(page.trigger);
  });
});

describe("Select as a sheet, clearing", () => {
  it("offers to clear under the list while there is something to clear", async () => {
    const onvaluechange = vi.fn<Changed>();
    const page = await sheet({ initial: "Banana", select: { onvaluechange } });
    const action = page.part("select.clear-action");
    expect(action?.textContent.trim()).toBe("Clear");
    expect(page.part("sheet.footer")?.contains(action)).toBe(true);
    await userEvent.click(action ?? document.body);
    await expect.poll(() => page.isOpen()).toBe(false);
    expect(page.value()).toBe("null");
    expect(onvaluechange).toHaveBeenCalledExactlyOnceWith(null, { option: null });
  });

  it.for([
    [{ initial: null }, "nothing is chosen"],
    [{ initial: "Banana", select: { required: true } }, "it is required"],
    [{ initial: "Banana", select: { clearable: false } }, "it cannot be cleared"],
  ] as const)("does not offer it when %o: %s", async ([props]) => {
    const page = await sheet(props);
    expect(page.part("select.clear-action")).toBeNull();
    expect(page.part("sheet.footer")).toBeNull();
  });
});

describe("Select as a sheet, with a search field", () => {
  it("puts focus in the search field, which stays above the list as it scrolls", async () => {
    const many = Array.from({ length: 60 }, (_, index) => `Item ${index + 1}`);
    const page = await sheet({ select: { searchable: true, options: many } });
    const field = page.search();
    expect(document.activeElement).toBe(field);
    const body = page.part("sheet.body");
    expect(body?.contains(field)).toBe(false);
    // Once the sheet has come up.
    await expect.poll(() => page.surface()?.getAnimations().length).toBe(0);
    const before = field.getBoundingClientRect().top;
    await press("{PageDown}{PageDown}{PageDown}");
    await expect.poll(() => body?.scrollTop).toBeGreaterThan(0);
    expect(field.getBoundingClientRect().top).toBe(before);
    expect(named(field, "aria-activedescendant")).toBe(page.row("Item 31"));
  });

  it("types into the search field, and empties it before Escape closes", async () => {
    const page = await sheet({ select: { searchable: true } });
    await press("bl");
    expect(page.listed()).toEqual(["Blueberry"]);
    await press("{Escape}");
    expect(page.isOpen()).toBe(true);
    expect(page.search().value).toBe("");
    await press("{Tab}");
    expect(page.isOpen()).toBe(true);
    expect(page.value()).toBe("null");
    await press("{Escape}");
    await expect.poll(() => page.isOpen()).toBe(false);
  });
});
