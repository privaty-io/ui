import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup } from "vitest-browser-svelte";
import { byId, pointerAway } from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import { comboPage, opened, type Opened, press } from "./combobox.fixture.js";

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

// Whether a key that reached the window was used up on its way.
function watchKey(key: string): () => boolean | undefined {
  let used: boolean | undefined;
  const note = (event: KeyboardEvent): void => {
    if (event.key === key) used = event.defaultPrevented;
  };
  window.addEventListener("keydown", note, { once: true });
  return () => used;
}

describe("Combobox, keys with the list closed", () => {
  it.for([
    ["{ArrowDown}", "dk", "Denmark"],
    ["{Alt>}{ArrowDown}{/Alt}", "dk", "Denmark"],
    ["{ArrowDown}", null, "Austria"],
    ["{ArrowUp}", "dk", "Germany"],
  ] as const)(
    "'%s' with the value %s opens the full list on %s",
    async ([keys, initial, active]) => {
      const page = await opened({ initial }, keys);
      expect(page.listed()).toHaveLength(5);
      expect(page.active()).toBe(active);
      expect(document.activeElement).toBe(page.input);
      expect(page.input.value).toBe(initial === null ? "" : "Denmark");
      expect("keyboard" in (page.part("combobox.listbox")?.dataset ?? {})).toBe(true);
    },
  );

  it.for(["{Home}", "{End}", "{ArrowLeft}", "{Tab}", "{Control>}{ArrowDown}{/Control}"])(
    "'%s' is the text field's, and opens nothing",
    async (keys) => {
      const page = await comboPage({ initial: "dk" });
      page.input.focus();
      await press(keys);
      expect(page.isOpen()).toBe(false);
    },
  );

  it.for(["Escape", "Enter"])("%s is not used up: it is the page's, or a form's", async (key) => {
    const page = await comboPage({ initial: "dk" });
    page.input.focus();
    const used = watchKey(key);
    await press(`{${key}}`);
    expect(used()).toBe(false);
    expect(page.isOpen()).toBe(false);
  });

  it("opens nothing while it is read-only, and calls the consumer's own handler too", async () => {
    const onkeydown = vi.fn<(event: Event) => void>();
    const page = await comboPage({ initial: "dk", combo: { readonly: true, onkeydown } });
    page.input.focus();
    await press("{ArrowDown}");
    expect(onkeydown).toHaveBeenCalledOnce();
    expect(page.isOpen()).toBe(false);
    expect(page.input.readOnly).toBe(true);
    expect(page.part("combobox.chevron")).toHaveProperty("disabled", true);
    expect(page.part("combobox.clear")).toBeNull();
  });
});

describe("Combobox, keys with the list open", () => {
  it("moves by the arrows, past a disabled option, and stops at the ends", async () => {
    const page = await opened({ combo: { options: withDisabled } });
    expect(page.active()).toBe("Apple");
    await press("{ArrowUp}");
    expect(page.active()).toBe("Apple");
    await press("{ArrowDown}");
    expect(page.active()).toBe("Banana");
    await press("{PageDown}{ArrowDown}");
    expect(page.active()).toBe("Cherry");
    await press("{PageUp}");
    expect(page.active()).toBe("Apple");
    expect(byId(page.input.getAttribute("aria-activedescendant"))).toBe(page.row("Apple"));
  });

  it("goes to the last option for ArrowUp when no row is active", async () => {
    const page = await comboPage({ combo: { freeText: true } });
    await page.type("b");
    await expect.poll(() => page.listed()).toEqual(["Belgium", "Brazil"]);
    await press("{ArrowUp}");
    expect(page.active()).toBe("Brazil");
  });

  it.for(["{ArrowLeft}", "{ArrowRight}", "{Home}", "{End}"])(
    "'%s' moves the text cursor, and no row is active any more",
    async (keys) => {
      const page = await opened({ initial: "dk" });
      expect(page.active()).toBe("Denmark");
      await press(keys);
      expect(page.active()).toBeUndefined();
      expect(page.input.hasAttribute("aria-activedescendant")).toBe(false);
      expect(page.isOpen()).toBe(true);
    },
  );
});

describe("Combobox, the keys that close its list", () => {
  it.for([
    ["{Alt>}{ArrowUp}{/Alt}", "trigger"],
    ["{Escape}", "escape"],
  ] as const)("'%s' closes, and the text stays as it was typed", async ([keys, reason]) => {
    const onopenchange = vi.fn<Opened>();
    const page = await comboPage({ initial: "dk", combo: { onopenchange } });
    await page.type("b");
    await expect.poll(() => page.active()).toBe("Belgium");
    await press(keys);
    await expect.poll(() => page.isOpen()).toBe(false);
    expect(onopenchange).toHaveBeenLastCalledWith(false, { reason });
    expect(page.input.value).toBe("b");
    expect(page.value()).toBe('"dk"');
    expect(document.activeElement).toBe(page.input);
  });

  it("settles the text for Enter when no row is active, and uses the key up", async () => {
    const page = await comboPage({ initial: "dk", combo: { freeText: true } });
    await page.type("be");
    await expect.poll(() => page.isOpen()).toBe(true);
    const used = watchKey("Enter");
    await press("{Enter}");
    await expect.poll(() => page.isOpen()).toBe(false);
    expect(used()).toBe(true);
    expect(page.value()).toBe('"be"');
  });
});

describe("Combobox, the wiring of its list", () => {
  it("names the list it controls, which is named by the field's label", async () => {
    const page = await opened({ initial: "dk" });
    const list = byId(page.input.getAttribute("aria-controls"));
    expect(list).toBe(page.part("combobox.listbox"));
    expect(list?.role).toBe("listbox");
    expect(list?.getAttribute("aria-labelledby")).toBe(page.part("field.label")?.id);
    expect(page.input.ariaExpanded).toBe("true");
    expect(page.row("Denmark").ariaSelected).toBe("true");
    expect(page.row("Belgium").ariaSelected).toBe("false");
    expect(page.surface()?.role).toBeNull();
  });

  it("has a chevron that is a button with a name, and no tab stop", async () => {
    const page = await comboPage({ initial: "dk" });
    const chevron = page.part("combobox.chevron");
    expect(chevron?.tagName).toBe("BUTTON");
    expect(chevron?.ariaLabel).toBe("Show suggestions");
    expect(chevron?.tabIndex).toBe(-1);
    expect(chevron?.ariaExpanded).toBe("false");
    expect(page.part("combobox.clear")?.tabIndex).toBe(-1);
    page.get("before").focus();
    await press("{Tab}{Tab}");
    expect(document.activeElement).toBe(page.get("after"));
  });
});
