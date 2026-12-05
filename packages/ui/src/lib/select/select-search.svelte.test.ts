import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { cleanup } from "vitest-browser-svelte";
import { userEvent } from "vitest/browser";
import {
  announced,
  announcerReady,
  clearAnnouncements,
  pointerAway,
} from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import { named, press, selectPage, type PageProps, type Queried } from "./select.fixture.js";

beforeAll(announcerReady);

afterEach(async () => {
  cleanup();
  clearAnnouncements();
  await pointerAway();
});

const places = [
  "Stockholm",
  { label: "North America", options: ["New York", "Montréal"] },
  { label: "Asia", options: [{ value: "tyo", label: "Tokyo", keywords: ["Japan"] }] },
];

async function searching(props: PageProps = {}) {
  const page = await selectPage({ ...props, select: { searchable: true, ...props.select } });
  await page.open();
  return page;
}

describe("Select with a search field", () => {
  it("puts focus in the field, which is the combobox of the list", async () => {
    const page = await searching({ initial: "Banana" });
    const field = page.search();
    expect(document.activeElement).toBe(field);
    expect(field.role).toBe("combobox");
    expect(named(field, "aria-controls")).toBe(page.part("select.listbox"));
    expect(named(field, "aria-activedescendant")).toBe(page.row("Banana"));
    expect(field.getAttribute("aria-label")).toBe("Search");
    expect(field.name).toBe("");
  });

  it("narrows the list as it is typed into, and starts on the first match", async () => {
    const page = await searching({ initial: "Cherry" });
    await userEvent.fill(page.search(), "b");
    expect(page.listed()).toEqual(["Banana", "Blueberry"]);
    expect(page.active()).toBe("Banana");
    expect(page.state()).toContain('"b"');
    await userEvent.fill(page.search(), "");
    expect(page.listed()).toHaveLength(5);
  });

  it("looks in labels and keywords, whatever the case and the accents, and drops empty groups", async () => {
    const page = await searching({ select: { options: places } });
    await userEvent.fill(page.search(), "MONTREAL");
    expect(page.listed()).toEqual(["Montréal"]);
    expect(page.part("select.group-label")?.textContent.trim()).toBe("North America");
    expect(page.container.querySelectorAll('[data-ui="select.group"]')).toHaveLength(1);
    await userEvent.fill(page.search(), "japan");
    expect(page.listed()).toEqual(["Tokyo"]);
  });

  it("marks what matched in a label", async () => {
    const page = await searching({ select: { options: places } });
    await userEvent.fill(page.search(), "new yo");
    const marks = [...page.row("New York").querySelectorAll("mark")];
    expect(marks.map((mark) => mark.textContent)).toEqual(["New", "Yo"]);
    expect(page.row("New York").textContent.trim()).toBe("New York");
  });

  it("says so when nothing matches, outside the list", async () => {
    const page = await searching();
    await userEvent.fill(page.search(), "zzz");
    const empty = page.part("select.empty");
    expect(empty?.textContent.trim()).toBe("No matches");
    expect(empty?.closest('[role="listbox"]')).toBeNull();
    expect(page.rows()).toHaveLength(0);
  });
});

describe("Select with a search field, its text", () => {
  it("empties the field with its clear button, and keeps the focus in it", async () => {
    const page = await searching({ select: { classes: { searchClear: "x-search-clear" } } });
    expect(page.part("select.search-clear")).toBeNull();
    await userEvent.fill(page.search(), "ch");
    expect(page.part("select.search-clear")?.classList.contains("x-search-clear")).toBe(true);
    await userEvent.click(page.part("select.search-clear") ?? document.body);
    expect(page.search().value).toBe("");
    expect(page.listed()).toHaveLength(5);
    expect(document.activeElement).toBe(page.search());
    expect(page.isOpen()).toBe(true);
  });

  it("tells of every change to the text, and empties it when the list closes", async () => {
    const onquerychange = vi.fn<Queried>();
    const page = await searching({ select: { onquerychange } });
    await userEvent.fill(page.search(), "ch");
    expect(onquerychange).toHaveBeenLastCalledWith("ch", {});
    await press("{Enter}");
    await expect.poll(() => page.isOpen()).toBe(false);
    expect(page.value()).toBe('"Cherry"');
    expect(page.state()).toContain('""');
    expect(onquerychange).toHaveBeenLastCalledWith("", {});
    await page.open();
    expect(page.search().value).toBe("");
    expect(page.listed()).toHaveLength(5);
  });

  it("announces how many are left, once the typing has settled", async () => {
    const page = await searching();
    await userEvent.fill(page.search(), "b");
    expect(announced()).toEqual([]);
    await expect.poll(() => announced(), { timeout: 2000 }).toContain("2 results");
  });
});

describe("Select with a search field, the trigger", () => {
  it("is a button that opens a dialog, named by the label and by what it shows", async () => {
    const page = await selectPage({ initial: "Banana", select: { searchable: true } });
    expect([page.trigger.tagName, page.trigger.getAttribute("role")]).toEqual(["BUTTON", null]);
    expect(page.root.querySelector("label")?.htmlFor).toBe(page.trigger.id);
    expect(page.trigger.getAttribute("aria-haspopup")).toBe("dialog");
    const names = (page.trigger.getAttribute("aria-labelledby") ?? "").split(" ");
    expect(names.map((id) => document.querySelector(`[id="${id}"]`)?.textContent.trim())).toEqual([
      "Fruit",
      "Banana",
    ]);
    await page.open();
    expect(named(page.trigger, "aria-controls")).toBe(page.surface());
    expect(page.surface()?.role).toBe("dialog");
    expect(named(page.surface(), "aria-labelledby")?.textContent.trim()).toBe("Fruit");
    expect(page.trigger.hasAttribute("aria-activedescendant")).toBe(false);
  });

  it("says in its name that it is required or read-only, which a button has no state for", async () => {
    const page = await selectPage({ select: { searchable: true, required: true, readonly: true } });
    const names = (page.trigger.getAttribute("aria-labelledby") ?? "").split(" ");
    const said = names.map((id) => document.querySelector(`[id="${id}"]`)?.textContent.trim());
    expect(said.at(0)).toContain("required");
    expect(said.at(-1)).toBe("read-only");
    expect(page.trigger.hasAttribute("aria-required")).toBe(false);
    expect(page.trigger.hasAttribute("aria-readonly")).toBe(false);
  });

  it("opens for a character typed on it, which becomes the search text, once", async () => {
    const page = await selectPage({ select: { searchable: true } });
    page.trigger.focus();
    await press("b");
    await expect.poll(() => page.isOpen()).toBe(true);
    await expect.poll(() => document.activeElement).toBe(page.search());
    expect(page.search().value).toBe("b");
    expect(page.listed()).toEqual(["Banana", "Blueberry"]);
    await press("l");
    expect(page.search().value).toBe("bl");
    expect(page.listed()).toEqual(["Blueberry"]);
  });
});
