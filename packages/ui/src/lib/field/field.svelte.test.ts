import { createRawSnippet } from "svelte";
import { afterEach, describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import { part, pointerAway, silence, stage } from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import { textInputs } from "../text-input/text-input.fixture.js";
import Host from "./field.fixture.svelte";
import Field from "./field.svelte";
import type { FieldControlArgs } from "./types.js";

type HostProps = Parameters<typeof render<typeof Host>>[1];

async function field(props: HostProps = {}) {
  const screen = await render(Host, { label: "Volume", ...props });
  const root = part(screen.container, "field");
  return {
    screen,
    root,
    control: () => root.querySelector<HTMLElement>('[data-test="control"]'),
  };
}

/** What the fixture exports, which the type-aware lint cannot see on a component. */
function exports(screen: { component: unknown }): { focusControl: () => void } {
  return screen.component as { focusControl: () => void };
}

function shared(from: HTMLElement): string[] {
  return ["field.label", "field.error", "field.description"].map(
    (name) => part(from, name).outerHTML,
  );
}

afterEach(async () => {
  vi.restoreAllMocks();
  await pointerAway();
});

describe("Field", () => {
  it("has the label, marker, error and description markup of a library control", async () => {
    const props = { id: "f", required: true, error: "Wrong", description: "Help" };
    const { root } = await field(props);
    const [input] = await textInputs([{ label: "Volume", ...props }]);
    expect(shared(root)).toEqual(shared(input));
    expect([...root.children].map((child) => (child as HTMLElement).dataset.ui)).toEqual([
      "field.label",
      "field.control",
      "field.error",
      "field.description",
    ]);
    expect(root.dataset.field).toBeDefined();
    expect(root.dataset.variant).toBe("plain");
  });

  it.for(["input", "button", "div", "component"] as const)(
    "names and describes a control that is a %s",
    async (control) => {
      const { root, control: target } = await field({
        control,
        error: "Wrong",
        description: "Help",
      });
      const element = target();
      const label = part(root, "field.label");
      expect(element?.getAttribute("aria-labelledby")).toBe(label.id);
      expect(label.getAttribute("for")).toBe(element?.id);
      expect(element?.getAttribute("aria-describedby")).toBe(
        `${element?.id}-error ${element?.id}-description`,
      );
      expect(element?.getAttribute("aria-invalid")).toBe("true");
    },
  );
});

describe("Field control", () => {
  it("sends the id and the naming attributes to the control, and the rest to the root", async () => {
    const { root, control } = await field({
      label: undefined,
      id: "volume",
      "aria-label": "Volume",
      "aria-describedby": "hint",
      "data-testid": "wrapper",
      title: "On the root",
      class: "w-40",
    });
    const element = control();
    expect(element?.id).toBe("volume");
    expect(element?.getAttribute("aria-label")).toBe("Volume");
    expect(element?.getAttribute("aria-describedby")).toBe("hint");
    expect(element?.hasAttribute("aria-labelledby")).toBe(false);
    expect(root.id).toBe("");
    expect(root.hasAttribute("aria-label")).toBe(false);
    expect(root.hasAttribute("aria-describedby")).toBe(false);
    expect(root.dataset.testid).toBe("wrapper");
    expect(root.title).toBe("On the root");
    expect(root.classList.contains("w-40")).toBe(true);
  });

  it("gives the control its state, as attributes and as the snippet's booleans", async () => {
    const { control } = await field({
      control: "div",
      required: true,
      disabled: true,
      readonly: true,
    });
    const element = control();
    expect(element?.getAttribute("aria-required")).toBe("true");
    expect(element?.hasAttribute("disabled")).toBe(true);
    expect(JSON.parse(element?.dataset.state ?? "")).toEqual({
      invalid: false,
      required: true,
      disabled: true,
      readonly: true,
      floated: true,
    });
  });
});

describe("Field ref and focus", () => {
  it("binds its root as ref and focuses the control with focus()", async () => {
    const staged = await stage(Host, [{ label: "Volume", control: "div" }], { bindRefs: true });
    expect(staged.refs()[0]).toBe(part(staged.container, "field"));
    const { screen, control } = await field({ control: "div" });
    exports(screen).focusControl();
    expect(document.activeElement).toBe(control());
  });
});

describe("Field snippet", () => {
  it("takes the control as a snippet passed as a prop", async () => {
    const children = createRawSnippet<[FieldControlArgs]>((args) => ({
      render: () => '<input data-test="raw" />',
      setup: (node) => {
        $effect(() => {
          for (const [name, value] of Object.entries(args().props)) {
            if (value !== undefined) node.setAttribute(name, String(value));
          }
        });
      },
    }));
    const { container } = await render(Field, { label: "Volume", description: "Help", children });
    const input = container.querySelector<HTMLElement>('[data-test="raw"]');
    expect(input?.id).toBe(part(container, "field.label").getAttribute("for"));
    expect(input?.getAttribute("aria-describedby")).toBe(`${input?.id}-description`);
  });
});

describe("Field label", () => {
  it.for(["input", "div"] as const)("focuses a control that is a %s when pressed", async (kind) => {
    const { root, control } = await field({ control: kind });
    await userEvent.click(part(root, "field.label"));
    expect(document.activeElement).toBe(control());
  });

  it("focuses a button without pressing it", async () => {
    const onpress = vi.fn<() => void>();
    const { root, control } = await field({ control: "button", onpress });
    await userEvent.click(part(root, "field.label"));
    expect(document.activeElement).toBe(control());
    expect(onpress).not.toHaveBeenCalled();
    await userEvent.click(control() as HTMLElement);
    expect(onpress).toHaveBeenCalledOnce();
  });
});

describe("Field box", () => {
  it.for([undefined, "sm", "md", "lg"] as const)(
    "draws the box of a library control at size %s",
    async (size) => {
      const { root } = await field({ variant: "box", size });
      const [input] = await textInputs([{ size }]);
      const box = getComputedStyle(part(root, "field.control"));
      const reference = getComputedStyle(part(input, "text-input.control"));
      expect(root.dataset.variant).toBe("box");
      for (const property of [
        "height",
        "borderTopWidth",
        "borderTopColor",
        "backgroundColor",
        "borderRadius",
        "paddingLeft",
      ] as const) {
        expect(box[property]).toBe(reference[property]);
      }
    },
  );

  it("shows the ring on the box while focus is inside", async () => {
    const { root, control } = await field({ variant: "box" });
    expect(getComputedStyle(part(root, "field.control")).outlineStyle).toBe("none");
    control()?.focus();
    await expect.poll(() => getComputedStyle(part(root, "field.control")).outlineWidth).toBe("2px");
  });
});

describe("Field variants", () => {
  it("draws nothing around a plain control, and focuses the control from an empty part of a box", async () => {
    const { root } = await field({});
    expect(getComputedStyle(part(root, "field.control")).borderTopWidth).toBe("0px");
    const boxed = await field({ variant: "box", control: "div" });
    await userEvent.click(part(boxed.root, "field.control"), { position: { x: 4, y: 4 } });
    expect(document.activeElement).toBe(boxed.control());
  });
});

describe("Field warnings", () => {
  it("warns when nothing received the props, and when nothing names it", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(silence);
    await field({ control: "none" });
    await expect
      .poll(() => warn.mock.calls.flat().join(" "))
      .toContain("Field: nothing inside it has the field's id");
    warn.mockClear();
    await field({ label: undefined });
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("Field: no name"));
  });

  it("is quiet when the control is wired and named", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(silence);
    await field({ control: "component", "aria-labelledby": "elsewhere", label: undefined });
    expect(warn).not.toHaveBeenCalled();
  });
});
