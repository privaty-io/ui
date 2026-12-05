import { afterEach, describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import { cancel, checkedFormOf } from "../field/hosts.fixture.js";
import { part, parts, pointerAway, px } from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import Bound from "./switch-bound.fixture.svelte";
import { exports, inputOf, shown, switches, thumbOf, trackOf } from "./switch.fixture.js";
import Switch from "./switch.svelte";
import type { SwitchChangeDetail } from "./types.js";

type Change = (checked: boolean, detail: SwitchChangeDetail) => void;

afterEach(async () => {
  vi.restoreAllMocks();
  await pointerAway();
});

function offset(root: HTMLElement): number {
  return thumbOf(root).getBoundingClientRect().left - trackOf(root).getBoundingClientRect().left;
}

function fill(root: HTMLElement): string {
  return getComputedStyle(trackOf(root)).backgroundColor;
}

describe("Switch", () => {
  it("renders a native checkbox with the role of a switch, named and described", async () => {
    const [root] = await switches([{ id: "notify", description: "By email", checked: true }]);
    const input = inputOf(root);
    expect(input.type).toBe("checkbox");
    expect(input.getAttribute("role")).toBe("switch");
    expect(input.id).toBe("notify");
    expect(input.checked).toBe(true);
    expect(part(root, "field.label").getAttribute("for")).toBe("notify");
    expect(input.getAttribute("aria-describedby")).toBe("notify-description");
    expect(input.hasAttribute("aria-busy")).toBe(false);
    expect(input.nextElementSibling).toBe(trackOf(root));
    expect(trackOf(root).getAttribute("aria-hidden")).toBe("true");
  });

  it("is toggled by its label, its track and Space, and not by Enter", async () => {
    const [root] = await switches([{}]);
    const input = inputOf(root);
    await userEvent.click(part(root, "field.label"));
    expect(input.checked).toBe(true);
    await userEvent.click(input);
    expect(input.checked).toBe(false);
    input.focus();
    await userEvent.keyboard(" ");
    expect(input.checked).toBe(true);
    await userEvent.keyboard("{Enter}");
    expect(input.checked).toBe(true);
  });

  it("fires change and commit together, once for a press", async () => {
    const calls: string[] = [];
    const [root] = await switches([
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
    expect(calls).toEqual(["change true", "commit true"]);
  });
});

describe("Switch and its binding", () => {
  it("writes a boolean, and follows a value that is set from outside", async () => {
    const oncheckedchange = vi.fn<Change>();
    const screen = await render(Bound, { control: { oncheckedchange } });
    const input = inputOf(screen.container);
    expect(shown(screen.container)).toBe("undefined");
    await userEvent.click(input);
    expect(shown(screen.container)).toBe("true");
    oncheckedchange.mockClear();
    exports(screen).set(false);
    await expect.poll(() => input.checked).toBe(false);
    expect(oncheckedchange).not.toHaveBeenCalled();
  });

  it("shows what the page holds when the page does not take the write", async () => {
    const screen = await render(Bound, { refuse: true, initial: true });
    const input = inputOf(screen.container);
    await userEvent.click(input);
    expect(input.checked).toBe(true);
    expect(shown(screen.container)).toBe("true");
  });
});

describe("Switch and its looks", () => {
  it("moves the thumb to the end when on, and fills the track", async () => {
    const [off, on] = await switches([{}, { checked: true }]);
    expect(offset(on)).toBeGreaterThan(offset(off) + 8);
    expect(fill(on)).not.toBe(fill(off));
  });

  it("stands at the end of the row when its label is at the start", async () => {
    const [root] = await switches([{ labelPlacement: "start" }], { class: "w-80" });
    const [label, track] = [part(root, "field.label"), trackOf(root)].map((element) =>
      element.getBoundingClientRect(),
    );
    expect(label.right).toBeLessThanOrEqual(track.left);
    expect(Math.abs(track.right - root.getBoundingClientRect().right)).toBeLessThan(1);
  });

  it("has the label at the end by default, and takes its own default from the config", async () => {
    const [plain] = await switches([{}], { config: { field: { labelPlacement: "top" } } });
    expect(plain.dataset.labelPlacement).toBe("end");
    const configured = await switches([{}], {
      config: { defaults: { Switch: { labelPlacement: "start", size: "lg" } } },
    });
    expect(configured.at(-1)?.dataset.labelPlacement).toBe("start");
    expect(configured.at(-1)?.dataset.size).toBe("lg");
  });
});

describe("Switch in a form", () => {
  it("submits its name and value when on, and nothing when off", async () => {
    const { onsend, press } = await checkedFormOf(Switch, [
      { name: "plain", checked: true },
      { name: "valued", value: "yes", checked: true },
      { name: "off" },
      { name: "disabled", checked: true, disabled: true },
    ]);
    await press("Submit");
    expect(onsend).toHaveBeenCalledWith([
      ["plain", "on"],
      ["valued", "yes"],
    ]);
  });

  it("returns to the state it mounted with on reset, without reporting a change", async () => {
    const oncheckedchange = vi.fn<Change>();
    const { container, bound, press } = await checkedFormOf(Switch, [
      { name: "a", oncheckedchange },
      { name: "b", checked: true, defaultChecked: false, oncheckedchange },
    ]);
    const inputs = parts(container, "switch.input") as HTMLInputElement[];
    await userEvent.click(inputs[0]);
    oncheckedchange.mockClear();
    await press("Reset");
    await expect.poll(() => inputs.map((input) => input.checked)).toEqual([false, false]);
    await expect.poll(bound).toBe("[false,false]");
    expect(oncheckedchange).not.toHaveBeenCalled();
  });

  it("stays as it is when the reset is cancelled", async () => {
    const { container, bound, press } = await checkedFormOf(Switch, [{ name: "a" }], {
      onreset: cancel,
    });
    const input = part(container, "switch.input") as HTMLInputElement;
    await userEvent.click(input);
    await press("Reset");
    await userEvent.click(part(container, "field.label"));
    await userEvent.click(part(container, "field.label"));
    expect(input.checked).toBe(true);
    expect(bound()).toBe("[true]");
  });
});

describe("Switch that takes no press", () => {
  it("stays as it is when read-only, and is natively disabled when disabled", async () => {
    const oncheckedchange = vi.fn<Change>();
    const [locked, off] = await switches([
      { readonly: true, checked: true, oncheckedchange },
      { disabled: true, oncheckedchange },
    ]);
    await userEvent.click(inputOf(locked));
    inputOf(locked).focus();
    await userEvent.keyboard(" ");
    expect(document.activeElement).toBe(inputOf(locked));
    expect(inputOf(locked).checked).toBe(true);
    expect(inputOf(locked).getAttribute("aria-readonly")).toBe("true");
    expect(inputOf(off).disabled).toBe(true);
    expect(oncheckedchange).not.toHaveBeenCalled();
  });
});

describe("Switch and its size", () => {
  it("draws a larger track for a larger size, with a hit area of at least 24px", async () => {
    const roots = await switches([{ size: "sm" }, { size: "md" }, { size: "lg" }]);
    const widths = roots.map((root) => trackOf(root).getBoundingClientRect().width);
    expect(widths[0]).toBeLessThan(widths[1]);
    expect(widths[1]).toBeLessThan(widths[2]);
    const input = inputOf(roots[0]).getBoundingClientRect();
    expect(input.height).toBeGreaterThanOrEqual(24);
    expect(input.width).toBeGreaterThanOrEqual(widths[0]);
  });

  it("draws a focus ring around the track for the keyboard", async () => {
    const [root] = await switches([{}]);
    await userEvent.keyboard("{Tab}");
    expect(document.activeElement).toBe(inputOf(root));
    expect(px(getComputedStyle(trackOf(root)).outlineWidth)).toBeGreaterThan(0);
  });

  it("grows the hit area for a coarse pointer, and keeps on and off apart in forced colors", async () => {
    const [root] = await switches([{ checked: true }]);
    expect(inputOf(root).className).toContain("pointer-coarse:min-h-ui-hit");
    expect(trackOf(root).className).toContain("]:bg-[Highlight]");
    expect(getComputedStyle(thumbOf(root)).borderTopStyle).toBe("solid");
  });
});
