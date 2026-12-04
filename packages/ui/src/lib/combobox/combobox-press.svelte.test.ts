import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup } from "vitest-browser-svelte";
import { userEvent } from "vitest/browser";
import { pointerAway } from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import { type Changed, comboPage, opened, press, type Queried } from "./combobox.fixture.js";

afterEach(async () => {
  cleanup();
  await pointerAway();
});

describe("Combobox, a press on its box", () => {
  it("opens the full list for a press on the field, on the option of its value", async () => {
    const page = await comboPage({ initial: "dk" });
    await userEvent.click(page.input);
    await expect.poll(() => page.listed()).toHaveLength(5);
    expect(page.active()).toBe("Denmark");
    expect("keyboard" in (page.part("combobox.listbox")?.dataset ?? {})).toBe(false);
    // A second press places the cursor, and closes nothing.
    await userEvent.click(page.input);
    expect(page.isOpen()).toBe(true);
  });

  it("has no active row for a press on a field that has no value", async () => {
    const page = await comboPage();
    await userEvent.click(page.input);
    await expect.poll(() => page.listed()).toHaveLength(5);
    expect(page.active()).toBeUndefined();
  });

  it("opens nothing for a press on its label, which only moves focus", async () => {
    const page = await comboPage({ initial: "dk" });
    await userEvent.click(page.part("field.label") ?? document.body);
    expect(document.activeElement).toBe(page.input);
    expect(page.isOpen()).toBe(false);
  });

  it("opens and closes for the chevron, with focus in the field", async () => {
    const page = await comboPage({ initial: "dk" });
    const chevron = page.part("combobox.chevron") ?? document.body;
    await userEvent.click(chevron);
    await expect.poll(() => page.isOpen()).toBe(true);
    expect(document.activeElement).toBe(page.input);
    expect(chevron.ariaExpanded).toBe("true");
    await userEvent.click(chevron);
    await expect.poll(() => page.isOpen()).toBe(false);
    expect(document.activeElement).toBe(page.input);
    expect(page.input.value).toBe("Denmark");
  });

  it("shows the full list again after text was typed and the list closed", async () => {
    const page = await comboPage({ initial: "dk" });
    await page.type("b");
    await expect.poll(() => page.listed()).toHaveLength(2);
    await press("{Escape}");
    await userEvent.click(page.part("combobox.chevron") ?? document.body);
    await expect.poll(() => page.listed()).toHaveLength(5);
    expect(page.input.value).toBe("b");
  });
});

describe("Combobox, clearing", () => {
  it("empties the field and the value for its button, with focus in the field", async () => {
    const onvaluechange = vi.fn<Changed>();
    const onquerychange = vi.fn<Queried>();
    const page = await comboPage({ initial: "dk", combo: { onvaluechange, onquerychange } });
    await userEvent.click(page.part("combobox.clear") ?? document.body);
    expect(page.value()).toBe("null");
    expect(page.input.value).toBe("");
    expect(document.activeElement).toBe(page.input);
    expect(onvaluechange).toHaveBeenCalledExactlyOnceWith(null, { option: null });
    expect(onquerychange).toHaveBeenCalledExactlyOnceWith("", { reason: "clear" });
    expect(page.part("combobox.clear")).toBeNull();
    expect(page.isOpen()).toBe(false);
  });

  it("has the button for text alone, and takes that away as well", async () => {
    const page = await comboPage();
    expect(page.part("combobox.clear")).toBeNull();
    await page.type("zz");
    await userEvent.click(page.part("combobox.clear") ?? document.body);
    expect(page.input.value).toBe("");
    expect(page.isOpen()).toBe(true);
    await expect.poll(() => page.listed()).toHaveLength(5);
    expect(page.active()).toBeUndefined();
  });

  it.for([{ clearable: false }, { required: true }, { disabled: true }])(
    "has no button with %o",
    async (combo) => {
      const page = await comboPage({ initial: "dk", combo });
      expect(page.part("combobox.clear")).toBeNull();
    },
  );
});

describe("Combobox with a footer", () => {
  it("goes into the footer for Tab, with the list open and the text as it was typed", async () => {
    const page = await opened({ initial: "dk", footer: true });
    await page.type("zz");
    await press("{Tab}");
    expect(document.activeElement).toBe(page.get("create"));
    expect(page.get("create").textContent).toBe("Create zz");
    expect(page.isOpen()).toBe(true);
    await press("{Enter}");
    expect(page.state()).toBe('true "zz" 1');
    await press("{Shift>}{Tab}{/Shift}");
    expect(document.activeElement).toBe(page.input);
    expect(page.input.value).toBe("zz");
  });

  it("closes and settles the text for Tab past the footer, and moves on", async () => {
    const page = await opened({ initial: "dk", footer: true });
    await page.type("zz");
    page.get("done").focus();
    await press("{Tab}");
    await expect.poll(() => page.isOpen()).toBe(false);
    expect(document.activeElement).toBe(page.get("after"));
    expect(page.input.value).toBe("Denmark");
  });

  it("closes for what the footer is handed, with focus back in the field", async () => {
    const page = await opened({ initial: "dk", footer: true });
    await page.type("zz");
    await userEvent.click(page.get("done"));
    await expect.poll(() => page.isOpen()).toBe(false);
    expect(document.activeElement).toBe(page.input);
    expect(page.input.value).toBe("zz");
  });
});
