import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup } from "vitest-browser-svelte";
import { userEvent } from "vitest/browser";
import { nameOf, part, pointerAway } from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import { menuPage, type Staged } from "./menu.fixture.js";

afterEach(async () => {
  vi.restoreAllMocks();
  cleanup();
  await pointerAway();
});

// New, Share (Copy link, More (Print)), Import (disabled), Close: as a sheet.
async function sheet(): Promise<Staged> {
  const page = await menuPage({
    kind: "nested",
    menu: { presentation: "sheet", title: "Document" },
  });
  await page.open();
  return page;
}

function surface(): HTMLElement {
  return part(document, "sheet");
}

function heading(): string {
  return part(document, "sheet.title").textContent.trim();
}

describe("Menu as a sheet", () => {
  it("is a modal dialog under its title, with the menu inside it and rows a finger can hit", async () => {
    const page = await sheet();
    expect(surface().getAttribute("role")).toBe("dialog");
    expect(surface().getAttribute("aria-modal")).toBe("true");
    expect(nameOf(surface())).toBe("Document");
    const [list] = page.lists();
    expect(list?.getAttribute("role")).toBe("menu");
    expect(list?.querySelector("h2, button")).toBeNull();
    expect(page.focus()).toBe("New");
    expect(page.row("New").getBoundingClientRect().height).toBeGreaterThanOrEqual(44);
    expect(document.querySelector('[data-ui="menu.back"]')).toBeNull();
  });

  it("shows a submenu in the menu's place, under its label, and goes back a level for Escape", async () => {
    const page = await sheet();
    await userEvent.keyboard("{ArrowDown}{ArrowRight}");
    await expect.poll(page.focus).toBe("Copy link");
    expect(page.lists()).toHaveLength(1);
    expect(page.rows()).toEqual(["Copy link", "More"]);
    expect(heading()).toBe("Share");
    expect(nameOf(page.lists()[0] ?? null)).toBe("Share");
    // No second sheet: one surface, and the first level kept in it.
    expect(document.querySelectorAll(":popover-open[data-presentation]")).toHaveLength(1);
    await userEvent.keyboard("{Escape}");
    await expect.poll(page.focus).toBe("Share");
    expect(heading()).toBe("Document");
    expect(page.rows()).toEqual(["New", "Share", "Import", "Close"]);
  });
});

describe("Menu as a sheet, its header", () => {
  it("has a way back in its header, which returns to the row it came from", async () => {
    const page = await sheet();
    await userEvent.click(page.row("Share"));
    await expect.poll(heading).toBe("Share");
    await userEvent.click(part(document, "menu.back"));
    await expect.poll(page.focus).toBe("Share");
    expect(heading()).toBe("Document");
    expect(document.querySelector('[data-ui="menu.back"]')).toBeNull();
  });

  it("keeps Tab in the sheet: the way back, the close button, the menu", async () => {
    const page = await sheet();
    await userEvent.keyboard("{ArrowDown}{Enter}");
    await expect.poll(page.focus).toBe("Copy link");
    const stops: string[] = [];
    await userEvent.keyboard("{Tab}");
    stops.push(page.focus());
    await userEvent.keyboard("{Tab}");
    stops.push(page.focus());
    await userEvent.keyboard("{Tab}");
    stops.push(page.focus());
    expect(stops).toEqual(["menu.back", "sheet.close", "Copy link"]);
    expect(surface().matches(":popover-open")).toBe(true);
  });

  it("closes every level with the sheet", async () => {
    const page = await sheet();
    await userEvent.keyboard("{ArrowDown}{Enter}");
    await expect.poll(heading).toBe("Share");
    await userEvent.click(part(document, "sheet.close"));
    await expect.poll(page.lists).toHaveLength(0);
    await expect.poll(page.focus).toBe("trigger");
    await page.open();
    expect(heading()).toBe("Document");
    expect(page.rows()).toEqual(["New", "Share", "Import", "Close"]);
  });
});
