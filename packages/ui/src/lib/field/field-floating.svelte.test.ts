import type { ComponentProps } from "svelte";
import { afterEach, describe, expect, it } from "vitest";
import { part, parts, pointerAway, stage } from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import Host from "./field.fixture.svelte";

// A floating label around a control the library does not have. The field is told whether the
// control is filled, or it is not, and then the browser is asked.

type HostProps = ComponentProps<typeof Host>;

const floating = { label: "Notes", variant: "box", labelPlacement: "floating" } as const;
// Transitions end at once, so a position can be read as soon as the state has changed.
const still = { class: "grid w-80 gap-2 [--ui-duration-fast:0s]" };
const transparent = "rgba(0, 0, 0, 0)";

async function fields(instances: HostProps[]) {
  const screen = await stage(
    Host,
    instances.map((instance) => ({ ...floating, ...instance })),
    still,
  );
  return { screen, roots: parts(screen.container, "field") };
}

function control(root: HTMLElement): HTMLElement {
  const found = root.querySelector<HTMLElement>('[data-test="control"]');
  if (!found) throw new Error("no control");
  return found;
}

/** The control, where it is an `<input>` or a `<textarea>`: what the tests read is on both. */
function textOf(root: HTMLElement): HTMLInputElement {
  return control(root) as HTMLInputElement;
}

/** Whether the label is small, at the top of the box. */
function floated(root: HTMLElement): boolean {
  return getComputedStyle(part(root, "field.label")).fontSize === "12px";
}

/** What the snippet was told. */
function told(root: HTMLElement): boolean {
  const state = JSON.parse(control(root).dataset.state ?? "{}") as {
    floated?: boolean;
  };
  return state.floated === true;
}

afterEach(pointerAway);

describe("Field floating label, told whether the control is filled", () => {
  it("rests and floats from filled and focus, and tells the snippet", async () => {
    const { screen, roots } = await fields([{ control: "div", filled: false }]);
    const [root] = roots;
    expect(root.dataset.labelPlacement).toBe("floating");
    expect([root.dataset.floated, floated(root), told(root)]).toEqual([undefined, false, false]);
    control(root).focus();
    await expect.poll(() => root.dataset.floated).toBe("");
    expect([floated(root), told(root)]).toEqual([true, true]);
    control(root).blur();
    await expect.poll(() => root.dataset.floated).toBeUndefined();
    expect([floated(root), told(root)]).toEqual([false, false]);
    await screen.rerender({ instances: [{ ...floating, control: "div", filled: true }] });
    expect([root.dataset.floated, root.dataset.filled]).toEqual(["", ""]);
    expect([floated(root), told(root)]).toEqual([true, true]);
  });

  it("leaves the control alone: no placeholder, and the browser is not asked", async () => {
    const { roots } = await fields([
      { control: "textarea", filled: false },
      { control: "textarea", filled: true },
    ]);
    for (const root of roots) {
      expect(control(root).hasAttribute("placeholder")).toBe(false);
      expect(control(root).dataset.fieldProbe).toBeUndefined();
    }
    textOf(roots[0]).value = "The field said it is empty";
    expect(roots.map((root) => floated(root))).toEqual([false, true]);
  });

  it("renders floating as top without a box, and asks nothing there", async () => {
    const { roots } = await fields([
      { variant: "plain" },
      { variant: "plain", control: "textarea" },
    ]);
    expect(roots.map((root) => root.dataset.labelPlacement)).toEqual(["top", "top"]);
    expect(textOf(roots[0]).placeholder).toBe("Type here");
    expect(getComputedStyle(control(roots[0]), "::placeholder").color).not.toBe(transparent);
    expect(control(roots[1]).hasAttribute("placeholder")).toBe(false);
    expect(control(roots[1]).dataset.fieldProbe).toBeUndefined();
  });
});

describe("Field floating label, told nothing, around a text control", () => {
  it.for(["input", "textarea"] as const)(
    "rests over an empty %s and floats over its text, typed or set from script",
    async (kind) => {
      const { roots } = await fields([{ control: kind }]);
      const [root] = roots;
      const element = textOf(root);
      expect(element.dataset.fieldProbe).toBe("");
      expect(floated(root)).toBe(false);
      element.value = "Set from script, without an event";
      expect(floated(root)).toBe(true);
      expect(root.dataset.floated).toBeUndefined();
      element.value = "";
      expect(floated(root)).toBe(false);
      element.focus();
      await expect.poll(() => root.dataset.floated).toBe("");
      element.value = "Typed";
      element.dispatchEvent(new InputEvent("input", { bubbles: true }));
      element.blur();
      await expect.poll(() => root.dataset.floated).toBeUndefined();
      expect(floated(root)).toBe(true);
    },
  );

  it("gives the control a blank placeholder, and hides the control's own while the label rests", async () => {
    const { roots } = await fields([{ control: "textarea" }, { control: "input" }]);
    const [blank, own] = roots.map((root) => textOf(root));
    const color = (): string => getComputedStyle(own, "::placeholder").color;
    expect(blank.getAttribute("placeholder")).toBe(" ");
    expect(own.placeholder).toBe("Type here");
    expect(color()).toBe(transparent);
    own.focus();
    await expect.poll(color).not.toBe(transparent);
    own.blur();
    await expect.poll(color).toBe(transparent);
  });

  it("asks through a component that forwards the props to an input", async () => {
    const { roots } = await fields([{ control: "component" }]);
    expect(floated(roots[0])).toBe(false);
    textOf(roots[0]).value = "Text";
    expect(floated(roots[0])).toBe(true);
  });
});

describe("Field floating label, told nothing, around any other control", () => {
  it.for(["div", "button"] as const)(
    "keeps the label floated around a %s, which cannot show that it is empty",
    async (kind) => {
      const { roots } = await fields([{ control: kind }, { control: kind, filled: false }]);
      expect(roots.map((root) => floated(root))).toEqual([true, false]);
      expect(roots.map((root) => root.dataset.floated)).toEqual([undefined, undefined]);
    },
  );
});
