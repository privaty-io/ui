import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup } from "vitest-browser-svelte";
import { userEvent } from "vitest/browser";
import { byId, nameOf, part, pointerAway, silence, stage, text } from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import MenuItem from "./menu-item.svelte";
import { menuPage, type Changed, type Checked, type Chosen, type Ran } from "./menu.fixture.js";

afterEach(async () => {
  vi.restoreAllMocks();
  cleanup();
  history.replaceState(null, "", location.pathname + location.search);
  await pointerAway();
});

describe("Menu and its trigger", () => {
  it("opens from the trigger as a menu named by it, with focus on the first item, and closes from it", async () => {
    const page = await menuPage();
    const trigger = page.get("trigger");
    expect(trigger.getAttribute("aria-haspopup")).toBe("menu");
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    expect(page.container.querySelector('[role="menu"]')).toBeNull();

    await userEvent.click(trigger);
    const [list] = page.lists();
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    expect(trigger.getAttribute("aria-controls")).toBe(list?.id);
    expect(nameOf(list ?? null)).toBe("Actions");
    expect(page.rows()).toEqual(["Rename", "Share", "Duplicate", "Delete"]);
    await expect.poll(page.focus).toBe("Rename");
    expect(part(document, "menu").dataset.presentation).toBe("popover");

    await userEvent.click(trigger);
    await expect.poll(() => page.container.querySelector('[role="menu"]')).toBeNull();
    expect(page.state()).toBe("false false name");
  });

  it("is named by its title, which a menu beside its button does not show", async () => {
    const page = await menuPage({ menu: { title: "Document" } });
    await page.open();
    const [list] = page.lists();
    expect(nameOf(list ?? null)).toBe("Document");
    expect(byId(list?.getAttribute("aria-labelledby"))?.hidden).toBe(true);
  });
});

describe("Menu without a trigger, and without items", () => {
  it("without a trigger is opened by the page, named by a label, and says so when it has none", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(silence);
    const page = await menuPage({ bare: true, menu: { "aria-label": "Tools" } });
    page.set(true);
    await expect.poll(page.focus).toBe("Rename");
    expect(page.lists()[0]?.getAttribute("aria-label")).toBe("Tools");
    expect(warn).not.toHaveBeenCalled();
    await userEvent.keyboard("{Escape}");
    await page.rerender({ bare: true, menu: {} });
    page.set(true);
    await expect.poll(page.focus).toBe("Rename");
    expect(warn.mock.calls.flat().join(" ")).toContain("no name");
  });

  it("without a trigger leaves Tab to the browser, and closes as focus leaves it", async () => {
    const onopenchange = vi.fn<Changed>();
    const page = await menuPage({ bare: true, menu: { "aria-label": "Tools", onopenchange } });
    page.set(true);
    await expect.poll(page.focus).toBe("Rename");
    await userEvent.keyboard("{Tab}");
    await expect.poll(page.lists).toHaveLength(0);
    expect(onopenchange).toHaveBeenLastCalledWith(false, { reason: "focus-out" });
    expect(page.state()).toBe("false false name");
  });

  it("does not open with nothing in it, and says so", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(silence);
    const page = await menuPage({ kind: "empty" });
    await userEvent.click(page.get("trigger"));
    await expect.poll(page.state).toBe("false false name");
    expect(page.lists()).toHaveLength(0);
    expect(warn.mock.calls.flat().join(" ")).toContain("no items");
  });
});

describe("Menu items", () => {
  it("runs an item once for a press and once for a key, and closes with the reason", async () => {
    const onrun = vi.fn<Ran>();
    const onopenchange = vi.fn<Changed>();
    const page = await menuPage({ onrun, menu: { onopenchange } });
    await page.open();
    await userEvent.click(page.row("Duplicate"));
    expect(onrun.mock.calls).toEqual([["duplicate"]]);
    await expect.poll(page.lists).toHaveLength(0);
    expect(onopenchange).toHaveBeenLastCalledWith(false, { reason: "select" });
    await expect.poll(page.focus).toBe("trigger");
    await page.open();
    await userEvent.keyboard("{Enter}");
    expect(onrun.mock.calls).toEqual([["duplicate"], ["rename"]]);
    await expect.poll(page.lists).toHaveLength(0);
  });

  it("stays open for an item that says so, and for every item where the menu does", async () => {
    const onrun = vi.fn<Ran>();
    const page = await menuPage({ onrun });
    await page.open();
    await userEvent.click(page.row("Delete"));
    expect(onrun.mock.calls).toEqual([["delete"]]);
    expect(page.lists()).toHaveLength(1);
    await page.rerender({ onrun, menu: { closeOnSelect: false } });
    await userEvent.click(page.row("Rename"));
    expect(onrun).toHaveBeenCalledTimes(2);
    expect(page.lists()).toHaveLength(1);
  });

  it("does nothing for a disabled item, which says that it is one and takes no focus", async () => {
    const onrun = vi.fn<Ran>();
    const page = await menuPage({ onrun });
    await page.open();
    const share = page.row("Share");
    expect(share.getAttribute("aria-disabled")).toBe("true");
    await userEvent.click(share, { force: true });
    expect(onrun).not.toHaveBeenCalled();
    expect(page.lists()).toHaveLength(1);
    expect(page.focus()).toBe("Rename");
  });

  it("renders nothing for an item outside a menu, and says so", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(silence);
    const screen = await stage(MenuItem, [{ children: text("Alone") }]);
    expect(screen.container.querySelector('[data-ui="menu-item"]')).toBeNull();
    expect(warn.mock.calls.flat().join(" ")).toContain("outside a Menu");
  });
});

describe("Menu, the kinds of item", () => {
  it("toggles a checkbox item and chooses among radio items, and reports what the user changed", async () => {
    const onchecked = vi.fn<Checked>();
    const onchosen = vi.fn<Chosen>();
    const page = await menuPage({
      kind: "kinds",
      onchecked,
      onchosen,
      menu: { closeOnSelect: false },
    });
    await page.open();
    const wrap = page.row("Wrap");
    expect(wrap.getAttribute("role")).toBe("menuitemcheckbox");
    expect(wrap.getAttribute("aria-checked")).toBe("false");
    await userEvent.click(wrap);
    expect(wrap.getAttribute("aria-checked")).toBe("true");
    expect(onchecked.mock.calls).toEqual([[true, {}]]);

    const [name, date] = [page.row("Name"), page.row("Date")];
    expect(name.getAttribute("role")).toBe("menuitemradio");
    await userEvent.click(date);
    await userEvent.click(date);
    expect([name, date].map((item) => item.getAttribute("aria-checked"))).toEqual([
      "false",
      "true",
    ]);
    expect(onchosen.mock.calls).toEqual([["date", {}]]);
    expect(page.state()).toBe("true true date");
    const group = part(document, "menu-group");
    expect(group.getAttribute("role")).toBe("group");
    expect(nameOf(group)).toBe("Sort by");
    expect(part(document, "menu-separator").getAttribute("role")).toBe("separator");
  });
});

describe("Menu, an item that is a link", () => {
  it("makes an item with href a link, named by its label and described by its description", async () => {
    const onrun = vi.fn<Ran>();
    const page = await menuPage({ kind: "kinds", onrun });
    await page.open();
    const docs = page.row("Docs");
    expect(docs.tagName).toBe("A");
    expect(docs.getAttribute("href")).toBe("#docs");
    expect(docs.getAttribute("role")).toBe("menuitem");
    expect(nameOf(docs)).toBe("Docs");
    expect(byId(docs.getAttribute("aria-describedby"))?.textContent.trim()).toBe("Opens the guide");
    const offline = page.row("Offline");
    expect(offline.tagName).toBe("DIV");
    expect(offline.hasAttribute("href")).toBe(false);
    // Enter on a link is the browser's: it follows the link, which is a click.
    await userEvent.keyboard("{Enter}");
    await expect.poll(() => location.hash).toBe("#docs");
    expect(onrun.mock.calls).toEqual([["docs"]]);
    await expect.poll(page.lists).toHaveLength(0);
  });
});
