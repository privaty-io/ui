import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import {
  announced,
  announcerReady,
  clearAnnouncements,
  part,
  pointerAway,
} from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import Bound from "./text-input-bound.fixture.svelte";
import { inputOf, textInputs } from "./text-input.fixture.js";
import type { TextInputChangeDetail, TextInputCommitDetail } from "./types.js";

type Change = (value: string, detail: TextInputChangeDetail) => void;
type Commit = (value: string, detail: TextInputCommitDetail) => void;

/** What the fixture exports, which the type-aware lint cannot see on a component. */
function exports(screen: { component: unknown }): { set: (text: string) => void } {
  return screen.component as { set: (text: string) => void };
}

function hasClear(root: HTMLElement): boolean {
  return root.querySelector('[data-ui="text-input.clear"]') !== null;
}

function shown(container: HTMLElement): string | null {
  return container.querySelector('[data-test="value"]')?.textContent ?? null;
}

beforeAll(announcerReady);

afterEach(async () => {
  vi.restoreAllMocks();
  clearAnnouncements();
  await pointerAway();
});

describe("TextInput value", () => {
  it("binds both ways, starting from undefined", async () => {
    const screen = await render(Bound);
    const input = inputOf(screen.container);
    expect(input.value).toBe("");
    expect(shown(screen.container)).toBe("undefined");
    await userEvent.type(input, "Ada");
    expect(shown(screen.container)).toBe('"Ada"');
    exports(screen).set("Grace");
    await expect.poll(() => input.value).toBe("Grace");
    await userEvent.clear(input);
    expect(shown(screen.container)).toBe('""');
  });

  it("reports every edit the user makes, and none made through the prop", async () => {
    const onvaluechange = vi.fn<Change>();
    const screen = await render(Bound, { initial: "A", input: { onvaluechange } });
    const input = inputOf(screen.container);
    await userEvent.type(input, "d");
    expect(onvaluechange).toHaveBeenLastCalledWith("Ad", { reason: "input" });
    exports(screen).set("Grace");
    await expect.poll(() => input.value).toBe("Grace");
    expect(onvaluechange).toHaveBeenCalledOnce();
  });

  it("reports text that arrives without a key, as autofill and a drop do", async () => {
    const onvaluechange = vi.fn<Change>();
    const [root] = await textInputs([{ onvaluechange }]);
    const input = inputOf(root);
    input.value = "ada@example.com";
    input.dispatchEvent(new InputEvent("input", { bubbles: true }));
    expect(onvaluechange).toHaveBeenCalledWith("ada@example.com", { reason: "input" });
    await expect.poll(() => root.dataset.filled).toBe("");
  });
});

describe("TextInput value and its consumer", () => {
  it("shows what the binding holds when it refuses or changes a write", async () => {
    const screen = await render(Bound, { digitsOnly: true, initial: "12" });
    const input = inputOf(screen.container);
    await userEvent.type(input, "a");
    expect(input.value).toBe("12");
    expect(shown(screen.container)).toBe('"12"');
    await userEvent.type(input, "3");
    expect(input.value).toBe("123");
  });

  it("calls the consumer's own handlers as well", async () => {
    const handlers = {
      oninput: vi.fn<() => void>(),
      onkeydown: vi.fn<() => void>(),
      onblur: vi.fn<() => void>(),
      onbeforeinput: vi.fn<() => void>(),
    };
    const [root] = await textInputs([handlers]);
    await userEvent.type(inputOf(root), "a");
    inputOf(root).blur();
    for (const handler of Object.values(handlers)) expect(handler).toHaveBeenCalledOnce();
  });
});

describe("TextInput commit", () => {
  it("commits on Enter and on blur, only text it has not reported", async () => {
    const onvaluecommit = vi.fn<Commit>();
    const [root] = await textInputs([{ value: "Ada", onvaluecommit }]);
    const input = inputOf(root);
    input.focus();
    await userEvent.keyboard("{Enter}");
    input.blur();
    expect(onvaluecommit).not.toHaveBeenCalled();
    await userEvent.type(input, "!");
    expect(onvaluecommit).not.toHaveBeenCalled();
    await userEvent.keyboard("{Enter}");
    expect(onvaluecommit).toHaveBeenLastCalledWith("Ada!", { reason: "enter" });
    input.blur();
    expect(onvaluecommit).toHaveBeenCalledOnce();
    await userEvent.type(input, "?");
    input.blur();
    expect(onvaluecommit).toHaveBeenLastCalledWith("Ada!?", { reason: "blur" });
    expect(onvaluecommit).toHaveBeenCalledTimes(2);
  });

  it("leaves the Enter that confirms a composition to the input method", async () => {
    const onvaluecommit = vi.fn<Commit>();
    const [root] = await textInputs([{ onvaluecommit }]);
    const input = inputOf(root);
    await userEvent.type(input, "a");
    const enter = { key: "Enter", bubbles: true, cancelable: true };
    input.dispatchEvent(new KeyboardEvent("keydown", { ...enter, isComposing: true }));
    // Safari sends that Enter with `isComposing` already false, and this key code.
    const safari = new KeyboardEvent("keydown", enter);
    Object.defineProperty(safari, "keyCode", { value: 229 });
    input.dispatchEvent(safari);
    expect(onvaluecommit).not.toHaveBeenCalled();
    input.dispatchEvent(new KeyboardEvent("keydown", enter));
    expect(onvaluecommit).toHaveBeenCalledWith("a", { reason: "enter" });
  });
});

describe("TextInput clear button", () => {
  it("is there only while there is text that can be cleared", async () => {
    const [empty, filled, locked, off, plain] = await textInputs([
      { clearable: true },
      { clearable: true, value: "Ada" },
      { clearable: true, value: "Ada", readonly: true },
      { clearable: true, value: "Ada", disabled: true },
      { value: "Ada" },
    ]);
    expect([empty, filled, locked, off, plain].map((root) => hasClear(root))).toEqual([
      false,
      true,
      false,
      false,
      false,
    ]);
    const clear = part(filled, "text-input.clear");
    expect(clear.getAttribute("type")).toBe("button");
    expect(clear.getAttribute("aria-label")).toBe("Clear");
    expect(clear.tabIndex).toBe(-1);
    expect(inputOf(filled).hasAttribute("aria-keyshortcuts")).toBe(false);
  });

  it("empties the text, moves focus to the input and reports it, without committing", async () => {
    const onvaluechange = vi.fn<Change>();
    const onvaluecommit = vi.fn<Commit>();
    const [root] = await textInputs([
      { clearable: true, value: "Ada", onvaluechange, onvaluecommit },
    ]);
    await userEvent.click(part(root, "text-input.clear"));
    expect(inputOf(root).value).toBe("");
    expect(document.activeElement).toBe(inputOf(root));
    expect(onvaluechange).toHaveBeenCalledWith("", { reason: "clear" });
    expect(onvaluecommit).not.toHaveBeenCalled();
    await expect.poll(() => root.querySelector('[data-ui="text-input.clear"]')).toBeNull();
    inputOf(root).blur();
    expect(onvaluecommit).toHaveBeenCalledWith("", { reason: "blur" });
  });

  it("does not blur an input that has focus", async () => {
    const onvaluecommit = vi.fn<Commit>();
    const [root] = await textInputs([{ clearable: true, onvaluecommit }]);
    await userEvent.type(inputOf(root), "Ada");
    await userEvent.click(part(root, "text-input.clear"));
    expect(document.activeElement).toBe(inputOf(root));
    expect(onvaluecommit).not.toHaveBeenCalled();
  });
});

describe("TextInput limit and counter", () => {
  it("stops typing at the limit, and says so once", async () => {
    const [root] = await textInputs([{ maxlength: 3, counter: true }]);
    const input = inputOf(root);
    const counter = part(root, "text-input.counter");
    expect(counter.textContent.trim()).toBe("0 / 3");
    expect(input.getAttribute("aria-describedby")).toBe(counter.id);
    await userEvent.type(input, "abcde");
    expect(input.value).toBe("abc");
    expect(counter.textContent.trim()).toBe("3 / 3");
    expect(counter.dataset.atLimit).toBe("");
    await expect.poll(() => announced()).toEqual(["Character limit reached"]);
  });

  it("lets text that is already too long be shortened, and nothing be added", async () => {
    const [root] = await textInputs([{ maxlength: 3, value: "abcdef" }]);
    const input = inputOf(root);
    expect(input.hasAttribute("maxlength")).toBe(false);
    await userEvent.type(input, "g");
    expect(input.value).toBe("abcdef");
    expect(input.validity.valid).toBe(true);
    await userEvent.keyboard("{Backspace}{Backspace}{Backspace}");
    expect(input.value).toBe("abc");
    await expect.poll(() => input.getAttribute("maxlength")).toBe("3");
    expect(announced()).toEqual([]);
  });

  it("counts without a limit, and only when asked", async () => {
    const [counted, plain] = await textInputs([{ counter: true, value: "Ada" }, { value: "Ada" }]);
    const counter = part(counted, "text-input.counter");
    expect(counter.textContent.trim()).toBe("3");
    expect(counter.dataset.atLimit).toBeUndefined();
    expect(plain.querySelector('[data-ui="text-input.counter"]')).toBeNull();
  });
});

describe("TextInput commit and text from outside", () => {
  it("reports no text that a script set, and goes by what was there when the user began", async () => {
    const onvaluecommit = vi.fn<Commit>();
    const screen = await render(Bound, { initial: "Ada", input: { onvaluecommit } });
    const input = inputOf(screen.container);
    exports(screen).set("Grace");
    await expect.poll(() => input.value).toBe("Grace");
    input.focus();
    input.blur();
    expect(onvaluecommit).not.toHaveBeenCalled();
    await userEvent.fill(input, "Ada");
    input.blur();
    expect(onvaluecommit.mock.calls).toEqual([["Ada", { reason: "blur" }]]);
  });
});
