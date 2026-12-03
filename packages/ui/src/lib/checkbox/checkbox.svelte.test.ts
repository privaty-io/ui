import { afterEach, describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import { part, pointerAway, stage } from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import Bound from "./checkbox-bound.fixture.svelte";
import { boxOf, checkboxes, exports, inputOf, shown } from "./checkbox.fixture.js";
import Checkbox from "./checkbox.svelte";
import type { CheckboxChangeDetail } from "./types.js";

type Change = (checked: boolean, detail: CheckboxChangeDetail) => void;

afterEach(async () => {
  vi.restoreAllMocks();
  await pointerAway();
});

describe("Checkbox", () => {
  it("renders a native checkbox under a drawn box, named by its label and described by its parts", async () => {
    const [root] = await checkboxes([
      { id: "agree", error: "Wrong", description: "Help", required: true },
    ]);
    const input = inputOf(root);
    expect(input.type).toBe("checkbox");
    expect(input.value).toBe("on");
    expect(input.id).toBe("agree");
    expect(part(root, "field.label").getAttribute("for")).toBe("agree");
    expect(input.getAttribute("aria-describedby")).toBe("agree-error agree-description");
    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(input.getAttribute("aria-required")).toBe("true");
    expect(input.required).toBe(false);
    expect(input.nextElementSibling).toBe(boxOf(root));
    expect(boxOf(root).getAttribute("aria-hidden")).toBe("true");
  });

  it("is toggled by its label, its box and Space, and not by Enter", async () => {
    const [root] = await checkboxes([{}]);
    const input = inputOf(root);
    await userEvent.click(part(root, "field.label"));
    expect(input.checked).toBe(true);
    expect(root.dataset.filled).toBe("");
    await userEvent.click(input);
    expect(input.checked).toBe(false);
    expect(root.dataset.filled).toBeUndefined();
    input.focus();
    await userEvent.keyboard(" ");
    expect(input.checked).toBe(true);
    await userEvent.keyboard("{Enter}");
    expect(input.checked).toBe(true);
  });

  it("passes what it does not know to the input, which is what `ref` gives", async () => {
    const screen = await stage(
      Checkbox,
      [{ label: "Agree", name: "agree", value: "yes", "data-track": "terms" }],
      { bindRefs: true },
    );
    const input = inputOf(screen.container);
    expect(input.name).toBe("agree");
    expect(input.value).toBe("yes");
    expect(input.dataset.track).toBe("terms");
    expect(screen.refs()[0]).toBe(input);
  });
});

describe("Checkbox and its binding", () => {
  it("reads undefined as unchecked, and writes a boolean", async () => {
    const screen = await render(Bound);
    const input = inputOf(screen.container);
    expect(input.checked).toBe(false);
    expect(shown(screen.container, "checked")).toBe("undefined");
    await userEvent.click(input);
    expect(shown(screen.container, "checked")).toBe("true");
    await userEvent.click(input);
    expect(shown(screen.container, "checked")).toBe("false");
  });

  it("follows a value that is set from outside, without reporting a change", async () => {
    const oncheckedchange = vi.fn<Change>();
    const screen = await render(Bound, { box: { oncheckedchange } });
    const input = inputOf(screen.container);
    exports(screen).set(true);
    await expect.poll(() => input.checked).toBe(true);
    exports(screen).set(undefined);
    await expect.poll(() => input.checked).toBe(false);
    expect(oncheckedchange).not.toHaveBeenCalled();
  });

  it("shows what the page holds when the page does not take the write", async () => {
    const oncheckedchange = vi.fn<Change>();
    const screen = await render(Bound, { refuse: true, box: { oncheckedchange } });
    const input = inputOf(screen.container);
    await userEvent.click(input);
    expect(input.checked).toBe(false);
    expect(shown(screen.container, "checked")).toBe("undefined");
    expect(oncheckedchange).toHaveBeenCalledExactlyOnceWith(true, {});
  });

  it("fires change and commit together, once for a press", async () => {
    const calls: string[] = [];
    const [root] = await checkboxes([
      {
        oncheckedchange: (checked) => {
          calls.push(`change ${checked}`);
        },
        onvaluecommit: (checked) => {
          calls.push(`commit ${checked}`);
        },
      },
    ]);
    await userEvent.click(inputOf(root));
    await userEvent.click(part(root, "field.label"));
    expect(calls).toEqual(["change true", "commit true", "change false", "commit false"]);
  });
});

describe("Checkbox in its mixed state", () => {
  it("is mixed to the browser, and marked for the server's markup", async () => {
    const [root] = await checkboxes([{ indeterminate: true }]);
    const input = inputOf(root);
    expect(input.indeterminate).toBe(true);
    expect(input.matches(":indeterminate")).toBe(true);
    expect(input.dataset.indeterminate).toBe("");
    expect(input.checked).toBe(false);
    expect(root.dataset.filled).toBe("");
  });

  it.for([false, true])(
    "turns checked with a press, whatever was under it (checked: %s)",
    async (initial) => {
      const oncheckedchange = vi.fn<Change>();
      const onindeterminatechange = vi.fn<Change>();
      const screen = await render(Bound, {
        initial,
        mixed: true,
        box: { oncheckedchange, onindeterminatechange },
      });
      const input = inputOf(screen.container);
      await userEvent.click(input);
      expect([input.checked, input.indeterminate]).toEqual([true, false]);
      expect(input.dataset.indeterminate).toBeUndefined();
      expect(shown(screen.container, "checked")).toBe("true");
      expect(shown(screen.container, "mixed")).toBe("false");
      expect(onindeterminatechange).toHaveBeenCalledExactlyOnceWith(false, {});
      expect(oncheckedchange).toHaveBeenCalledExactlyOnceWith(true, {});
    },
  );

  it("follows a mixed state that is set from outside", async () => {
    const screen = await render(Bound, { initial: true });
    const input = inputOf(screen.container);
    exports(screen).setMixed(true);
    await expect.poll(() => input.indeterminate).toBe(true);
    expect(input.dataset.indeterminate).toBe("");
    exports(screen).setMixed(false);
    await expect.poll(() => input.indeterminate).toBe(false);
    expect(input.checked).toBe(true);
  });
});

describe("Checkbox that takes no press", () => {
  it("stays as it is when read-only, can be focused, and says so", async () => {
    const oncheckedchange = vi.fn<Change>();
    const [root, mixed] = await checkboxes([
      { readonly: true, checked: true, oncheckedchange },
      { readonly: true, indeterminate: true, oncheckedchange },
    ]);
    const input = inputOf(root);
    await userEvent.click(input);
    await userEvent.click(part(root, "field.label"));
    input.focus();
    await userEvent.keyboard(" ");
    await userEvent.click(inputOf(mixed));
    expect(document.activeElement).toBe(inputOf(mixed));
    expect(input.checked).toBe(true);
    expect([inputOf(mixed).checked, inputOf(mixed).indeterminate]).toEqual([false, true]);
    expect(input.getAttribute("aria-readonly")).toBe("true");
    expect(input.dataset.readonly).toBe("");
    expect(root.dataset.readonly).toBe("");
    expect(oncheckedchange).not.toHaveBeenCalled();
  });

  it("is natively disabled when disabled", async () => {
    const oncheckedchange = vi.fn<Change>();
    const [root] = await checkboxes([{ disabled: true, oncheckedchange }]);
    const input = inputOf(root);
    expect(input.disabled).toBe(true);
    expect(root.dataset.disabled).toBe("");
    await userEvent.click(part(root, "field.label"), { force: true });
    expect(input.checked).toBe(false);
    expect(oncheckedchange).not.toHaveBeenCalled();
  });
});
