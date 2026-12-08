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
import { type Changed, comboPage, press, type Queried, type Staged } from "./combobox.fixture.js";

beforeAll(announcerReady);

afterEach(async () => {
  cleanup();
  clearAnnouncements();
  await pointerAway();
});

// The ways of being done with the text. Enter chooses while a row is active, so the list is
// closed first.
const ways: [string, (page: Staged) => Promise<void>][] = [
  ["Tab", () => press("{Tab}")],
  ["a press outside", (page) => userEvent.click(page.get("outside"))],
  ["Enter with no row to choose", () => press("{Escape}{Enter}")],
];

// What was said of the field itself. How many rows match is said as well where the typing took
// longer than the moment the field waits before it says so, as under the whole suite now and
// then.
const ofTheField = (): string[] => announced().filter((text) => text.startsWith("Country"));

describe.for(ways)("Combobox, the text when the field is left by %s", ([, leave]) => {
  it("takes the one option the text names, whatever its case", async () => {
    const onvaluechange = vi.fn<Changed>();
    const page = await comboPage({ initial: "dk", combo: { onvaluechange } });
    await page.type("brazil");
    await leave(page);
    await expect.poll(() => page.value()).toBe('"br"');
    expect(page.input.value).toBe("Brazil");
    expect(onvaluechange).toHaveBeenCalledOnce();
    expect(page.isOpen()).toBe(false);
  });

  it("puts the value's label back for text that names none, and says so", async () => {
    const onquerychange = vi.fn<Queried>();
    const page = await comboPage({ initial: "dk", combo: { onquerychange } });
    // A row is active by now, which leaving never chooses.
    await page.type("b");
    await expect.poll(() => page.active()).toBe("Belgium");
    await leave(page);
    await expect.poll(() => page.input.value).toBe("Denmark");
    expect(page.value()).toBe('"dk"');
    expect(onquerychange).toHaveBeenLastCalledWith("Denmark", { reason: "restore" });
    await expect.poll(ofTheField).toEqual(["Country: restored to Denmark"]);
  });

  it("empties a field that may be, and puts the label back in one that may not", async () => {
    const page = await comboPage({ initial: "dk" });
    await page.type("");
    await leave(page);
    await expect.poll(() => page.value()).toBe("null");
    cleanup();
    const required = await comboPage({ initial: "dk", combo: { required: true } });
    await required.type("");
    await leave(required);
    await expect.poll(() => required.input.value).toBe("Denmark");
    expect(required.value()).toBe('"dk"');
  });

  it("takes the text as it stands, trimmed, where any text will do", async () => {
    const onvaluechange = vi.fn<Changed>();
    const page = await comboPage({ combo: { freeText: true, onvaluechange } });
    await page.type(" Paris ");
    await leave(page);
    await expect.poll(() => page.value()).toBe('"Paris"');
    expect(page.input.value).toBe("Paris");
    expect(onvaluechange).toHaveBeenCalledExactlyOnceWith("Paris", { option: null });
  });
});

describe("Combobox, text that is not kept", () => {
  it("says that a field with no value was cleared, and changes nothing it holds", async () => {
    const page = await comboPage();
    await page.type("zz");
    await press("{Tab}");
    await expect.poll(() => announced()).toEqual(["Country: cleared"]);
    expect(page.value()).toBe("null");
    expect(page.input.value).toBe("");
  });

  it("says how many options the text has left, once the typing rests", async () => {
    const page = await comboPage();
    await page.type("b");
    await expect.poll(() => page.listed()).toHaveLength(2);
    expect(announced()).toEqual([]);
    await expect.poll(() => announced(), { timeout: 2000 }).toEqual(["2 results"]);
    await page.type("zz");
    await expect.poll(() => announced(), { timeout: 2000 }).toContain("No matches");
  });

  it("says nothing when the field is left as it was", async () => {
    const onquerychange = vi.fn<Queried>();
    const page = await comboPage({ initial: "dk", combo: { onquerychange } });
    page.input.focus();
    await press("{ArrowDown}{Escape}{Tab}");
    expect(document.activeElement).toBe(page.get("after"));
    expect(onquerychange).not.toHaveBeenCalled();
    expect(announced()).toEqual([]);
  });
});
