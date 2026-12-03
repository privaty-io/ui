import Filter from "@lucide/svelte/icons/funnel";
import { afterEach, describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { bound } from "../field/hosts.fixture.js";
import { markup, part, parts, pointerAway } from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import { clearOf, inputOf, searchInputs } from "./search-input.fixture.js";
import SearchInput from "./search-input.svelte";
import type { SearchInputChangeDetail, SearchInputCommitDetail } from "./types.js";

type Change = (value: string, detail: SearchInputChangeDetail) => void;
type Commit = (value: string, detail: SearchInputCommitDetail) => void;

function leading(root: HTMLElement): HTMLElement {
  return part(root, "search-input.leading");
}

afterEach(async () => {
  vi.restoreAllMocks();
  await pointerAway();
});

describe("SearchInput", () => {
  it("renders the field's parts around a searchbox that carries the id", async () => {
    const [root] = await searchInputs([{ id: "q", error: "Wrong", description: "Help" }]);
    const input = inputOf(root);
    expect(input.id).toBe("q");
    expect(input.getAttribute("role")).toBe("searchbox");
    expect(part(root, "field.label").getAttribute("for")).toBe("q");
    expect(input.getAttribute("aria-describedby")).toBe("q-error q-description");
    expect(input.getAttribute("aria-invalid")).toBe("true");
    // A text input: no engine draws a clear button or a decoration of its own on one.
    expect(input.type).toBe("text");
    expect(input.getAttribute("inputmode")).toBe("search");
    expect(input.getAttribute("enterkeyhint")).toBe("search");
  });

  it("shows the search icon unless icon or leading takes its place", async () => {
    const [plain, other, led] = await searchInputs([
      {},
      { icon: Filter },
      { leading: markup("<span>in:</span>") },
    ]);
    const drawn = (root: HTMLElement): string | undefined =>
      leading(root).querySelector("svg")?.innerHTML;
    expect(drawn(plain)).toBeDefined();
    expect(drawn(other)).toBeDefined();
    expect(drawn(other)).not.toBe(drawn(plain));
    expect(drawn(led)).toBeUndefined();
    expect(leading(led).textContent.trim()).toBe("in:");
    expect([plain, other, led].map((root) => root.dataset.icon)).toEqual(["", "", undefined]);
  });
});

describe("SearchInput content and binding", () => {
  it("puts trailing content after the text and before the clear button", async () => {
    const [root] = await searchInputs([{ value: "oak", trailing: markup("<kbd>/</kbd>") }]);
    const names = [...part(root, "search-input.control").children].map(
      (child) => (child as HTMLElement).dataset.ui,
    );
    expect(names).toEqual([
      "search-input.leading",
      "search-input.input",
      "search-input.trailing",
      "search-input.clear",
    ]);
  });

  it("binds both ways, starting from undefined", async () => {
    const { container, shown, set } = await bound(SearchInput, { label: "Search" });
    const input = inputOf(container);
    expect(shown()).toBe("undefined");
    await userEvent.type(input, "oak");
    expect(shown()).toBe('"oak"');
    set("pine");
    await expect.poll(() => input.value).toBe("pine");
    await userEvent.click(clearOf(container) as HTMLElement);
    expect(shown()).toBe('""');
  });
});

describe("SearchInput change and commit", () => {
  it("reports every edit, commits on Enter changed or not, and never on blur", async () => {
    const onvaluechange = vi.fn<Change>();
    const onvaluecommit = vi.fn<Commit>();
    const [root] = await searchInputs([{ onvaluechange, onvaluecommit }]);
    const input = inputOf(root);
    await userEvent.type(input, "oak");
    expect(onvaluechange).toHaveBeenCalledTimes(3);
    expect(onvaluechange).toHaveBeenLastCalledWith("oak", { reason: "input" });
    input.blur();
    expect(onvaluecommit).not.toHaveBeenCalled();
    input.focus();
    await userEvent.keyboard("{Enter}{Enter}");
    expect(onvaluecommit.mock.calls).toEqual([
      ["oak", { reason: "enter" }],
      ["oak", { reason: "enter" }],
    ]);
  });

  it("clears with its button: the text goes, focus comes to the input, and both callbacks say so", async () => {
    const onvaluechange = vi.fn<Change>();
    const onvaluecommit = vi.fn<Commit>();
    const [root] = await searchInputs([{ value: "oak", onvaluechange, onvaluecommit }]);
    const button = clearOf(root) as HTMLElement;
    expect(button.getAttribute("aria-label")).toBe("Clear search");
    expect(button.tabIndex).toBe(-1);
    await userEvent.click(button);
    expect(inputOf(root).value).toBe("");
    expect(document.activeElement).toBe(inputOf(root));
    expect(onvaluechange.mock.calls).toEqual([["", { reason: "clear" }]]);
    expect(onvaluecommit.mock.calls).toEqual([["", { reason: "clear" }]]);
    await expect.poll(() => clearOf(root)).toBeNull();
  });
});

describe("SearchInput Escape", () => {
  it("clears with Escape and marks the key as used, and leaves Escape on an empty field alone", async () => {
    const onvaluecommit = vi.fn<Commit>();
    const used: boolean[] = [];
    const seen = (event: KeyboardEvent): void => {
      used.push(event.defaultPrevented);
    };
    window.addEventListener("keydown", seen);
    const [root] = await searchInputs([{ value: "oak", onvaluecommit }]);
    const input = inputOf(root);
    expect(input.getAttribute("aria-keyshortcuts")).toBe("Escape");
    input.focus();
    await userEvent.keyboard("{Escape}");
    expect(input.value).toBe("");
    expect(document.activeElement).toBe(input);
    await userEvent.keyboard("{Escape}");
    window.removeEventListener("keydown", seen);
    expect(used).toEqual([true, false]);
    expect(onvaluecommit.mock.calls).toEqual([["", { reason: "clear" }]]);
  });

  it("offers no clearing where there is no text or the text cannot change", async () => {
    const [empty, locked, off, kept] = await searchInputs([
      {},
      { value: "oak", readonly: true },
      { value: "oak", disabled: true },
      { value: "oak", clearable: false },
    ]);
    expect([empty, locked, off, kept].map((root) => clearOf(root))).toEqual([
      null,
      null,
      null,
      null,
    ]);
    inputOf(locked).focus();
    await userEvent.keyboard("{Escape}");
    expect(inputOf(locked).value).toBe("oak");
    expect(inputOf(locked).hasAttribute("aria-keyshortcuts")).toBe(false);
    // Escape is the field's key, with the button or without it.
    inputOf(kept).focus();
    await userEvent.keyboard("{Escape}");
    expect(inputOf(kept).value).toBe("");
  });
});

describe("SearchInput loading", () => {
  it("puts a spinner in the icon's place after the delay, moves nothing, and stays usable", async () => {
    const [idle, busy] = await searchInputs([
      {},
      { loading: true, style: "--ui-delay-spinner: 60ms" },
    ]);
    expect(inputOf(busy).getAttribute("aria-busy")).toBe("true");
    expect(inputOf(idle).hasAttribute("aria-busy")).toBe(false);
    expect(busy.dataset.loading).toBe("");
    expect(parts(busy, "search-input.spinner")).toHaveLength(0);
    await expect.poll(() => parts(busy, "search-input.spinner")).toHaveLength(1);
    expect(leading(busy).dataset.spinning).toBe("");
    expect(leading(busy).getBoundingClientRect().width).toBe(
      leading(idle).getBoundingClientRect().width,
    );
    expect(inputOf(busy).getBoundingClientRect().left).toBe(
      inputOf(idle).getBoundingClientRect().left,
    );
    expect(getComputedStyle(leading(busy).firstElementChild as Element).visibility).toBe("hidden");
    await userEvent.type(inputOf(busy), "oak");
    expect(inputOf(busy).value).toBe("oak");
  });
});
