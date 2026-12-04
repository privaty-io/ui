import Plus from "@lucide/svelte/icons/plus";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup } from "vitest-browser-svelte";
import { userEvent } from "vitest/browser";
import { formOf } from "../field/hosts.fixture.js";
import { markup, part, pointerAway, still } from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import {
  Field,
  fruits,
  press,
  selectPage,
  type PageProps,
  type Opened,
  type Queried,
} from "./select.fixture.js";

afterEach(async () => {
  cleanup();
  await pointerAway();
});

async function searching(props: PageProps = {}) {
  const page = await selectPage({ ...props, select: { searchable: true, ...props.select } });
  await page.open();
  return page;
}

describe("Select with a search field, keys in the field", () => {
  it("moves the highlight with the arrows and the page keys, and chooses with Enter", async () => {
    const page = await searching();
    await press("{ArrowDown}{ArrowDown}");
    expect(page.active()).toBe("Banana");
    expect(document.activeElement).toBe(page.search());
    await press("{Enter}");
    await expect.poll(() => page.isOpen()).toBe(false);
    expect(page.value()).toBe('"Banana"');
    await expect.poll(() => document.activeElement).toBe(page.trigger);
  });

  it("types a space, and leaves Home and End to the text", async () => {
    const page = await searching({ select: { options: ["Newark", "New York", "New Zealand"] } });
    await press("new y");
    expect(page.search().value).toBe("new y");
    expect(page.listed()).toEqual(["New York"]);
    expect(page.isOpen()).toBe(true);
    await userEvent.fill(page.search(), "");
    await press("{ArrowDown}");
    await press("{End}");
    expect(page.active()).toBe("New York");
    await press("{Home}");
    expect(page.active()).toBe("New York");
  });

  it("empties the text for the first Escape and closes for the second", async () => {
    const onopenchange = vi.fn<Opened>();
    const page = await searching({ select: { onopenchange } });
    await userEvent.fill(page.search(), "ch");
    await press("{Escape}");
    expect(page.search().value).toBe("");
    expect(page.isOpen()).toBe(true);
    await press("{Escape}");
    await expect.poll(() => page.isOpen()).toBe(false);
    expect(onopenchange).toHaveBeenLastCalledWith(false, { reason: "escape" });
    expect(page.value()).toBe("null");
  });
});

describe("Select with a search field, in a form", () => {
  it("never submits the form it is in", async () => {
    const host = await formOf(Field, [{ searchable: true, name: "fruit", options: fruits }]);
    still(host.container);
    const trigger = part(host.container, "select.trigger");
    await userEvent.click(trigger);
    const field = part(host.container, "select.search");
    await userEvent.fill(field, "zzz");
    await press("{Enter}");
    expect(trigger.ariaExpanded).toBe("true");
    await userEvent.fill(field, "ch");
    await press("{Enter}");
    await expect.poll(() => trigger.ariaExpanded).toBe("false");
    expect(host.bound()).toBe('["Cherry"]');
    expect(host.onsend).not.toHaveBeenCalled();
  });
});

describe("Select with a search field, Tab on the way out", () => {
  it.for([
    ["{Tab}", "after"],
    ["{Shift>}{Tab}{/Shift}", "before"],
  ] as const)("'%s' after typing only closes, and moves on", async ([keys, landed]) => {
    const onopenchange = vi.fn<Opened>();
    const page = await searching({ select: { onopenchange } });
    await userEvent.fill(page.search(), "ch");
    expect(page.active()).toBe("Cherry");
    await press(keys);
    await expect.poll(() => page.isOpen()).toBe(false);
    expect(page.value()).toBe("null");
    expect(document.activeElement).toBe(page.get(landed));
    expect(onopenchange).toHaveBeenLastCalledWith(false, { reason: "focus-out" });
  });

  it("chooses the row an arrow key went to", async () => {
    const page = await searching();
    await userEvent.fill(page.search(), "b");
    await press("{ArrowDown}");
    await press("{Tab}");
    await expect.poll(() => page.isOpen()).toBe(false);
    expect(page.value()).toBe('"Blueberry"');
    expect(document.activeElement).toBe(page.get("after"));
  });

  it("forgets the arrow key once the text changes again", async () => {
    const page = await searching();
    await press("{ArrowDown}");
    await press("ch");
    expect(page.active()).toBe("Cherry");
    await press("{Tab}");
    await expect.poll(() => page.isOpen()).toBe(false);
    expect(page.value()).toBe("null");
  });

  it("goes into a footer first, and back to the field from there", async () => {
    const page = await searching({ footer: true });
    await press("{ArrowDown}");
    await press("{Tab}");
    expect(document.activeElement).toBe(page.get("create"));
    expect(page.isOpen()).toBe(true);
    expect(page.value()).toBe("null");
    await press("{Shift>}{Tab}{/Shift}");
    expect(document.activeElement).toBe(page.search());
    await press("{Tab}{Tab}{Tab}");
    await expect.poll(() => page.isOpen()).toBe(false);
    expect(document.activeElement).toBe(page.get("after"));
  });
});

describe("Select, options and messages of the consumer's own", () => {
  it("leaves the list alone with the filter off, and starts on the first of what arrives", async () => {
    const onquerychange = vi.fn<Queried>();
    const page = await searching({ select: { filter: false, onquerychange } });
    await userEvent.fill(page.search(), "zzz");
    expect(page.listed()).toHaveLength(5);
    expect(onquerychange).toHaveBeenLastCalledWith("zzz", {});
    const select = { searchable: true, filter: false as const, options: ["Zucchini", "Zest"] };
    await page.rerender({ select });
    await expect.poll(() => page.listed()).toEqual(["Zucchini", "Zest"]);
    expect(page.active()).toBe("Zucchini");
  });

  it("asks a filter of the consumer's own", async () => {
    const page = await searching({
      select: { filter: (option, query) => option.label.endsWith(query) },
    });
    await userEvent.fill(page.search(), "y");
    expect(page.listed()).toEqual(["Blueberry", "Cherry"]);
  });
});

describe("Select, the messages and the content of its list", () => {
  it("shows a loading row after the options there are, outside the list", async () => {
    const page = await searching({ select: { loading: true } });
    const loading = page.part("select.loading");
    expect(loading?.textContent.trim()).toBe("Loading…");
    expect(loading?.closest('[role="listbox"]')).toBeNull();
    expect(page.listed()).toHaveLength(5);
    expect(page.part("select.empty")).toBeNull();
    await page.rerender({ select: { searchable: true, loading: true, options: [] } });
    expect(page.part("select.loading")).not.toBeNull();
    expect(page.part("select.empty")).toBeNull();
  });

  it("says that there is nothing to list", async () => {
    const page = await selectPage({ select: { options: [] } });
    await page.open();
    expect(page.part("select.empty")?.textContent.trim()).toBe("No options");
  });

  it("draws rows, the box and the empty message with the consumer's snippets", async () => {
    const page = await searching({ custom: true, initial: "Apple" });
    expect(page.get("selection").textContent).toBe("Chosen: Apple");
    await userEvent.fill(page.search(), "ap");
    const states = page.rows().map((row) => row.querySelector('[data-test="row-state"]'));
    expect(states.map((state) => state?.textContent.replaceAll(/\s+/gu, " ").trim())).toEqual([
      "selected active ap",
      "ap",
    ]);
    await userEvent.fill(page.search(), "zz");
    expect(page.get("nothing").textContent).toBe('Nothing for "zz"');
  });

  it("takes leading content and an icon for the box", async () => {
    const page = await selectPage({ select: { leading: markup("<b>In</b>") } });
    expect(page.part("select.leading")?.textContent.trim()).toBe("In");
    expect("icon" in page.root.dataset).toBe(false);
    await page.rerender({ select: { icon: Plus } });
    expect(page.part("select.leading")?.querySelector("svg")).not.toBeNull();
    expect("icon" in page.root.dataset).toBe(true);
  });
});
