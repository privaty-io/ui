import { afterEach, describe, expect, it } from "vitest";
import { cleanup } from "vitest-browser-svelte";
import { page as browser, userEvent } from "vitest/browser";
import { byId, pointerAway } from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import { comboPage, type PageProps, press, type Staged } from "./combobox.fixture.js";

afterEach(async () => {
  cleanup();
  await browser.viewport(1000, 700);
  await pointerAway();
});

async function sheet(props: PageProps = {}, keys = "{ArrowDown}"): Promise<Staged> {
  const page = await comboPage({ ...props, combo: { presentation: "sheet", ...props.combo } });
  page.input.focus();
  await press(keys);
  await expect.poll(() => page.surface()?.dataset.ui).toBe("sheet");
  return page;
}

describe("Combobox, where its list is a sheet", () => {
  it("is one on a compact viewport, and the field in the page then takes no text", async () => {
    await browser.viewport(320, 700);
    const page = await comboPage({ initial: "dk" });
    expect(page.input.ariaHasPopup).toBe("dialog");
    expect(page.input.inputMode).toBe("none");
    expect(page.input.readOnly).toBe(false);
    await userEvent.click(page.input);
    await expect.poll(() => page.surface()?.dataset.ui).toBe("sheet");
    expect(page.surface()?.role).toBe("dialog");
    expect(page.part("sheet.title")?.textContent.trim()).toBe("Country");
  });

  it("has a field of its own with the text selected, wired to the list under it", async () => {
    const page = await sheet({ initial: "dk" });
    const field = page.search();
    await expect.poll(() => document.activeElement).toBe(field);
    expect(field.value).toBe("Denmark");
    expect([field.selectionStart, field.selectionEnd]).toEqual([0, 7]);
    expect(field.role).toBe("combobox");
    expect(field.getAttribute("aria-labelledby")).toBe(page.part("field.label")?.id);
    expect(byId(field.getAttribute("aria-controls"))).toBe(page.part("combobox.listbox"));
    expect(byId(field.getAttribute("aria-activedescendant"))).toBe(page.row("Denmark"));
    expect(page.listed()).toHaveLength(5);
  });

  it.for(["{Enter}", "{ArrowDown}", "{Alt>}{ArrowDown}{/Alt}"])(
    "opens for '%s' on the field in the page",
    async (keys) => {
      const page = await sheet({ initial: "dk" }, keys);
      expect(page.isOpen()).toBe(true);
    },
  );

  it("takes what is typed on the field in the page as the first text in its own", async () => {
    const page = await sheet({ initial: "dk" }, "b");
    const field = page.search();
    await expect.poll(() => document.activeElement).toBe(field);
    expect(field.value).toBe("b");
    expect(page.listed()).toEqual(["Belgium", "Brazil"]);
    await press("r");
    await expect.poll(() => page.listed()).toEqual(["Brazil"]);
    expect(field.value).toBe("br");
    expect(page.value()).toBe('"dk"');
  });
});

describe("Combobox, the keys in its sheet", () => {
  it("chooses the active row for Enter, and gives focus back to the field in the page", async () => {
    const page = await sheet({ initial: "dk" }, "b");
    await expect.poll(() => page.active()).toBe("Belgium");
    await press("{ArrowDown}{Enter}");
    await expect.poll(() => page.isOpen()).toBe(false);
    expect(page.value()).toBe('"br"');
    expect(page.input.value).toBe("Brazil");
    await expect.poll(() => document.activeElement).toBe(page.input);
  });

  it("keeps Tab inside, and settles the text when Escape closes it", async () => {
    const page = await sheet({ initial: "dk" }, "z");
    await expect.poll(() => document.activeElement).toBe(page.search());
    await press("{Tab}");
    expect(page.surface()?.contains(document.activeElement)).toBe(true);
    expect(page.isOpen()).toBe(true);
    await press("{Escape}");
    await expect.poll(() => page.isOpen()).toBe(false);
    expect(page.input.value).toBe("Denmark");
    expect(page.value()).toBe('"dk"');
  });

  it("takes the text as typed for Enter where any text will do, and for its close button", async () => {
    const page = await sheet({ combo: { freeText: true } }, "P");
    await expect.poll(() => document.activeElement).toBe(page.search());
    expect(page.part("combobox.empty")).toBeNull();
    await press("aris{Enter}");
    await expect.poll(() => page.isOpen()).toBe(false);
    expect(page.value()).toBe('"Paris"');
    cleanup();
    const other = await sheet({ combo: { freeText: true } }, "O");
    await press("slo");
    await userEvent.click(other.part("sheet.close") ?? document.body);
    await expect.poll(() => other.isOpen()).toBe(false);
    expect(other.value()).toBe('"Oslo"');
  });
});

describe("Combobox, the clear button in its sheet", () => {
  it("clears with the button of its field, and stays open with focus in it", async () => {
    const page = await sheet({ initial: "dk" });
    await userEvent.click(page.part("combobox.search-clear") ?? document.body);
    expect(page.value()).toBe("null");
    expect(page.search().value).toBe("");
    expect(page.isOpen()).toBe(true);
    expect(document.activeElement).toBe(page.search());
    expect(page.part("combobox.search-clear")).toBeNull();
  });

  it("has no such button where the field cannot be emptied", async () => {
    const page = await sheet({ initial: "dk", combo: { required: true } });
    expect(page.part("combobox.search-clear")).toBeNull();
  });
});
