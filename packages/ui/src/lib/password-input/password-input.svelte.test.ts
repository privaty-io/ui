import { afterEach, describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import { bound } from "../field/hosts.fixture.js";
import { part, parts, pointerAway, silence } from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import Bound from "./password-input-bound.fixture.svelte";
import { inputOf, known, passwordInputs, revealOf } from "./password-input.fixture.js";
import PasswordInput from "./password-input.svelte";
import type {
  PasswordInputChangeDetail,
  PasswordInputCommitDetail,
  PasswordInputRevealDetail,
} from "./types.js";

type Change = (value: string, detail: PasswordInputChangeDetail) => void;
type Commit = (value: string, detail: PasswordInputCommitDetail) => void;
type Reveal = (revealed: boolean, detail: PasswordInputRevealDetail) => void;

/** What the fixture exports, which the type-aware lint cannot see on a component. */
function exports(screen: { component: unknown }): { set: (revealed: boolean) => void } {
  return screen.component as { set: (revealed: boolean) => void };
}

afterEach(async () => {
  vi.restoreAllMocks();
  await pointerAway();
});

describe("PasswordInput", () => {
  it("renders the field's parts around a masked input that carries the id", async () => {
    const [root] = await passwordInputs([
      { id: "pw", value: "secret", error: "Wrong", description: "Help" },
    ]);
    const input = inputOf(root);
    expect(input.id).toBe("pw");
    expect(input.type).toBe("password");
    expect(input.value).toBe("secret");
    expect(input.getAttribute("autocomplete")).toBe("current-password");
    expect(input.getAttribute("autocapitalize")).toBe("none");
    expect(input.getAttribute("spellcheck")).toBe("false");
    expect(part(root, "field.label").getAttribute("for")).toBe("pw");
    expect(input.getAttribute("aria-describedby")).toBe("pw-error pw-description");
    expect(input.getAttribute("aria-invalid")).toBe("true");
  });

  it("shows and hides the text with a toggle that is a tab stop and says which it did", async () => {
    const [root] = await passwordInputs([{ value: "secret" }]);
    const [input, toggle] = [inputOf(root), revealOf(root)];
    expect(toggle.getAttribute("aria-label")).toBe("Show password");
    expect(toggle.getAttribute("aria-pressed")).toBe("false");
    expect(toggle.getAttribute("aria-controls")).toBe(input.id);
    expect(toggle.tabIndex).toBe(0);
    const masked = toggle.querySelector("svg")?.innerHTML;
    await userEvent.click(toggle);
    expect(input.type).toBe("text");
    expect(toggle.getAttribute("aria-pressed")).toBe("true");
    expect(toggle.querySelector("svg")?.innerHTML).not.toBe(masked);
    await userEvent.click(toggle);
    expect(input.type).toBe("password");
    expect(input.value).toBe("secret");
  });
});

describe("PasswordInput toggle", () => {
  it("keeps the text, the caret and the selection when it is toggled", async () => {
    const [root] = await passwordInputs([{ value: "secret" }]);
    const [input, toggle] = [inputOf(root), revealOf(root)];
    const state = (): unknown[] => [
      input.type,
      input.value,
      input.selectionStart,
      input.selectionEnd,
    ];
    input.focus();
    input.setSelectionRange(1, 4);
    await userEvent.click(toggle);
    await expect.poll(state).toEqual(["text", "secret", 1, 4]);
    input.setSelectionRange(2, 2);
    await userEvent.click(toggle);
    await expect.poll(state).toEqual(["password", "secret", 2, 2]);
  });

  it("leaves focus in the input for a pointer press, and on the toggle for a key press", async () => {
    const [root] = await passwordInputs([{ value: "secret" }]);
    const [input, toggle] = [inputOf(root), revealOf(root)];
    input.focus();
    await userEvent.click(toggle);
    expect(document.activeElement).toBe(input);
    toggle.focus();
    await userEvent.keyboard("{Enter}");
    expect(input.type).toBe("password");
    expect(document.activeElement).toBe(toggle);
  });
});

describe("PasswordInput revealed", () => {
  it("binds both ways, and reports only what the user toggled", async () => {
    const onrevealedchange = vi.fn<Reveal>();
    const screen = await render(Bound, { input: { onrevealedchange } });
    const input = inputOf(screen.container);
    const shown = (): string | undefined =>
      screen.container.querySelector('[data-test="revealed"]')?.textContent;
    await userEvent.click(revealOf(screen.container));
    expect(shown()).toBe("true");
    expect(onrevealedchange.mock.calls).toEqual([[true, {}]]);
    exports(screen).set(false);
    await expect.poll(() => input.type).toBe("password");
    exports(screen).set(true);
    await expect.poll(() => input.type).toBe("text");
    expect(onrevealedchange).toHaveBeenCalledOnce();
  });

  it("has no toggle when it is not revealable, and stays masked whatever revealed says", async () => {
    const [root] = await passwordInputs([{ value: "secret", revealable: false, revealed: true }]);
    expect(parts(root, "password-input.reveal")).toHaveLength(0);
    expect(inputOf(root).type).toBe("password");
  });

  it("disables the toggle with the field, and keeps it for a read-only one", async () => {
    const [off, locked] = await passwordInputs([
      { value: "secret", disabled: true },
      { value: "secret", readonly: true },
    ]);
    expect(revealOf(off).disabled).toBe(true);
    expect(inputOf(off).disabled).toBe(true);
    await userEvent.click(revealOf(locked));
    expect(inputOf(locked).type).toBe("text");
    expect(inputOf(locked).readOnly).toBe(true);
  });
});

describe("PasswordInput value", () => {
  it("binds both ways, reports every edit, and commits on Enter and blur what it has not reported", async () => {
    const onvaluechange = vi.fn<Change>();
    const onvaluecommit = vi.fn<Commit>();
    const control = { label: "Password", ...known, onvaluechange, onvaluecommit };
    const { container, shown, set } = await bound(PasswordInput, control);
    const input = inputOf(container);
    expect(shown()).toBe("undefined");
    await userEvent.type(input, "abc");
    expect(shown()).toBe('"abc"');
    expect(onvaluechange).toHaveBeenLastCalledWith("abc", { reason: "input" });
    await userEvent.keyboard("{Enter}");
    input.blur();
    expect(onvaluecommit.mock.calls).toEqual([["abc", { reason: "enter" }]]);
    set("xyz");
    await expect.poll(() => input.value).toBe("xyz");
    await userEvent.type(input, "!");
    input.blur();
    expect(onvaluecommit).toHaveBeenLastCalledWith("xyz!", { reason: "blur" });
  });

  it("stops at maxlength", async () => {
    const [root] = await passwordInputs([{ maxlength: 4 }]);
    await userEvent.type(inputOf(root), "abcdef");
    expect(inputOf(root).value).toBe("abcd");
  });

  it("warns in development when it is not told what it is to the browser", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(silence);
    await passwordInputs([{ autocomplete: "new-password" }]);
    expect(warn).not.toHaveBeenCalled();
    await passwordInputs([{ autocomplete: undefined }]);
    await expect
      .poll(() => warn.mock.calls.flat().join(" "))
      .toContain("PasswordInput: no autocomplete");
  });
});
