import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup } from "vitest-browser-svelte";
import { userEvent } from "vitest/browser";
import { pointerAway } from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import {
  type Changed,
  comboPage,
  opened,
  type Opened,
  press,
  type Queried,
} from "./combobox.fixture.js";

afterEach(async () => {
  cleanup();
  await pointerAway();
});

describe("Combobox, what its field shows", () => {
  it("shows the label of its value, and follows a value that is set from outside", async () => {
    const onvaluechange = vi.fn<Changed>();
    const onquerychange = vi.fn<Queried>();
    const page = await comboPage({ initial: "dk", combo: { onvaluechange, onquerychange } });
    expect(page.input.value).toBe("Denmark");
    expect(page.state()).toBe('false "Denmark" 0');
    page.set("be");
    await expect.poll(() => page.input.value).toBe("Belgium");
    page.set(null);
    await expect.poll(() => page.input.value).toBe("");
    expect(onvaluechange).not.toHaveBeenCalled();
    expect(onquerychange).not.toHaveBeenCalled();
  });

  it.for([
    [false, ""],
    [true, "Paris"],
  ] as const)(
    "keeps a value with no option, with freeText %s shown as '%s'",
    async ([free, text]) => {
      const page = await comboPage({ initial: "Paris", combo: { freeText: free } });
      expect(page.input.value).toBe(text);
      page.input.focus();
      await press("{Tab}");
      expect(page.value()).toBe('"Paris"');
    },
  );

  it("shows the label of a value whose option only comes later", async () => {
    const page = await comboPage({ initial: "fi" });
    expect(page.input.value).toBe("");
    await page.rerender({ initial: "fi", combo: { options: [{ value: "fi", label: "Finland" }] } });
    await expect.poll(() => page.input.value).toBe("Finland");
  });
});

describe("Combobox, what its field is", () => {
  it("is a text field that says what it is, with the browser's own help switched off", async () => {
    const page = await comboPage({ initial: "dk", combo: { id: "country", name: "c" } });
    const { input } = page;
    expect(input.id).toBe("country");
    expect(input.type).toBe("text");
    expect(input.name).toBe("");
    expect(input.role).toBe("combobox");
    expect(input.ariaAutoComplete).toBe("list");
    expect(input.ariaExpanded).toBe("false");
    expect(input.ariaHasPopup).toBe("listbox");
    expect(input.getAttribute("aria-keyshortcuts")).toBe("Alt+ArrowDown");
    expect(input.autocomplete).toBe("off");
    expect(input.spellcheck).toBe(false);
    expect(page.root.querySelector('input[type="hidden"]')).toHaveProperty("value", "dk");
  });
});

describe("Combobox, typing", () => {
  it("opens the list, narrows it, and makes the best match the active row", async () => {
    const onquerychange = vi.fn<Queried>();
    const onvaluechange = vi.fn<Changed>();
    const page = await comboPage({ initial: "dk", combo: { onquerychange, onvaluechange } });
    await page.type("b");
    await expect.poll(() => page.listed()).toEqual(["Belgium", "Brazil"]);
    expect(page.active()).toBe("Belgium");
    expect(page.row("Belgium").querySelector("mark")?.textContent).toBe("B");
    await press("r");
    await expect.poll(() => page.listed()).toEqual(["Brazil"]);
    expect(page.active()).toBe("Brazil");
    expect(page.state()).toBe('true "br" 0');
    expect(page.value()).toBe('"dk"');
    expect(onvaluechange).not.toHaveBeenCalled();
    expect(onquerychange.mock.calls).toEqual([
      ["b", { reason: "input" }],
      ["br", { reason: "input" }],
    ]);
  });

  it("has no active row in a field that was emptied, so Enter there takes no option", async () => {
    const page = await comboPage({ initial: "dk" });
    await page.type("b");
    await expect.poll(() => page.active()).toBe("Belgium");
    await press("{Backspace}");
    await expect.poll(() => page.listed()).toHaveLength(5);
    expect(page.active()).toBeUndefined();
    expect(page.input.hasAttribute("aria-activedescendant")).toBe(false);
    await press("{Enter}");
    await expect.poll(() => page.isOpen()).toBe(false);
    expect(page.value()).toBe("null");
  });

  it("says so when nothing matches, and lists again when something does", async () => {
    const page = await comboPage();
    await page.type("zz");
    await expect.poll(() => page.part("combobox.empty")?.textContent.trim()).toBe("No matches");
    expect(page.isOpen()).toBe(true);
    await page.type("au");
    await expect.poll(() => page.listed()).toEqual(["Austria"]);
  });

  it("leaves the list to whoever brings the options, and shows that they are coming", async () => {
    const page = await comboPage({ combo: { filter: false, loading: true } });
    await page.type("zz");
    await expect.poll(() => page.listed()).toHaveLength(5);
    expect(page.part("combobox.loading")?.textContent.trim()).toBe("Loading…");
  });
});

describe("Combobox with freeText, typing", () => {
  it("has no active row until an arrow key goes to one", async () => {
    const page = await comboPage({ combo: { freeText: true } });
    await page.type("b");
    await expect.poll(() => page.listed()).toEqual(["Belgium", "Brazil"]);
    expect(page.active()).toBeUndefined();
    await press("{ArrowDown}");
    expect(page.active()).toBe("Belgium");
  });

  it("closes a list that has nothing to suggest, and opens it again when it has", async () => {
    const onopenchange = vi.fn<Opened>();
    const page = await comboPage({ combo: { freeText: true, onopenchange } });
    await page.type("b");
    await expect.poll(() => page.isOpen()).toBe(true);
    await press("x");
    await expect.poll(() => page.isOpen()).toBe(false);
    expect(page.part("combobox.empty")).toBeNull();
    await press("{Backspace}");
    await expect.poll(() => page.listed()).toEqual(["Belgium", "Brazil"]);
    expect(onopenchange.mock.calls).toEqual([
      [true, { reason: "trigger" }],
      [true, { reason: "trigger" }],
    ]);
  });
});

describe("Combobox, choosing", () => {
  it("takes the active row for Enter: its value, its label, and the list closed", async () => {
    const calls: string[] = [];
    const note = (line: string): void => {
      calls.push(line);
    };
    const page = await comboPage({
      combo: {
        onvaluechange: (value, { option }) => {
          note(`change ${value} ${option?.label}`);
        },
        onvaluecommit: (value) => {
          note(`commit ${value}`);
        },
        onquerychange: (text, { reason }) => {
          note(`text ${text} ${reason}`);
        },
        onopenchange: (open, { reason }) => {
          note(`open ${open} ${reason}`);
        },
      },
    });
    await page.type("b");
    await expect.poll(() => page.active()).toBe("Belgium");
    calls.length = 0;
    await press("{Enter}");
    await expect.poll(() => page.isOpen()).toBe(false);
    expect(page.value()).toBe('"be"');
    expect(page.input.value).toBe("Belgium");
    expect(document.activeElement).toBe(page.input);
    expect(page.input.selectionStart).toBe(7);
    expect(calls).toEqual([
      "change be Belgium",
      "commit be",
      "text Belgium select",
      "open false select",
    ]);
  });
});

describe("Combobox, choosing with a press", () => {
  it("takes a row that is pressed, with focus still in the field", async () => {
    const page = await opened({ initial: "dk" });
    await userEvent.click(page.row("Brazil"));
    await expect.poll(() => page.isOpen()).toBe(false);
    expect(page.value()).toBe('"br"');
    expect(page.input.value).toBe("Brazil");
    expect(document.activeElement).toBe(page.input);
  });

  it("does not take a disabled row", async () => {
    const options = [{ value: "x", label: "Xanadu", disabled: true }, "Yonder"];
    const page = await opened({ combo: { options } });
    await userEvent.click(page.row("Xanadu"), { force: true });
    expect(page.isOpen()).toBe(true);
    expect(page.value()).toBe("null");
  });
});
