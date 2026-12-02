import Plus from "@lucide/svelte/icons/plus";
import type { Component } from "svelte";
import { afterEach, describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import Button from "../button/button.svelte";
import {
  part,
  parts,
  pointerAway,
  silence,
  stage,
  type Surroundings,
  text,
} from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import Bound from "./toggle-button.fixture.svelte";
import ToggleButton from "./toggle-button.svelte";

// The props are a union of the text form and the icon-only form, which is more than the generic
// helper can carry. The text form goes through this looser type.
type TextForm = Record<string, unknown>;
const Loose = ToggleButton as unknown as Component<Record<string, unknown>>;

async function toggles(instances: TextForm[], surroundings?: Surroundings): Promise<HTMLElement[]> {
  const props = instances.map((instance) => ({ children: text("Bold"), ...instance }));
  const { container } = await stage(Loose, props, surroundings);
  return parts(container, "toggle-button");
}

function style(element: Element | undefined): CSSStyleDeclaration {
  if (!element) throw new Error("no toggle button was rendered");
  return getComputedStyle(element);
}

// A ring inside a filled button, a stronger border on the others.
function boundary(look: CSSStyleDeclaration): string {
  return look.borderTopColor + look.boxShadow;
}

afterEach(async () => {
  vi.restoreAllMocks();
  await pointerAway();
});

describe("ToggleButton", () => {
  it("is a button that never submits, and says whether it is pressed", async () => {
    const [off, on, submit] = await toggles([{}, { pressed: true }, { type: "submit" }]);
    expect(off?.tagName).toBe("BUTTON");
    expect(off?.getAttribute("aria-pressed")).toBe("false");
    expect(on?.getAttribute("aria-pressed")).toBe("true");
    expect(submit.getAttribute("type")).toBe("button");
    expect(off?.dataset.variant).toBe("secondary");
  });

  it("toggles on click, Enter and Space, and tells the page each time", async () => {
    const onpressedchange = vi.fn();
    const onclick = vi.fn();
    const [button] = await toggles([{ onpressedchange, onclick }]);

    await userEvent.click(button);
    expect(button?.getAttribute("aria-pressed")).toBe("true");
    button?.focus();
    await userEvent.keyboard("{Enter}");
    expect(button?.getAttribute("aria-pressed")).toBe("false");
    await userEvent.keyboard(" ");
    expect(button?.getAttribute("aria-pressed")).toBe("true");

    expect(onpressedchange.mock.calls).toEqual([
      [true, {}],
      [false, {}],
      [true, {}],
    ]);
    expect(onclick).toHaveBeenCalledTimes(3);
  });
});

describe("ToggleButton in each state and size", () => {
  it("looks pressed by more than a color, in every variant and tone", async () => {
    const variants = ["primary", "secondary", "ghost"] as const;
    const cases = variants.flatMap((variant) => [
      { variant },
      { variant, tone: "critical" as const },
    ]);
    const off = await toggles(cases);
    const on = await toggles(cases.map((props) => Object.assign({ pressed: true }, props)));
    for (const [index, pressed] of on.entries()) {
      const before = style(off[index]);
      const after = style(pressed);
      expect(after.backgroundColor, `${index} wash`).not.toBe(before.backgroundColor);
      expect(boundary(after), `${index} boundary`).not.toBe(boundary(before));
      expect(pressed.classList.contains("forced-colors:aria-pressed:bg-[Highlight]")).toBe(true);
    }
  });

  it("is as wide pressed as it is unpressed", async () => {
    const [off, on] = await toggles([{}, { pressed: true }]);
    expect(on?.getBoundingClientRect().width).toBe(off?.getBoundingClientRect().width);
  });

  it("is as tall as a button of the same size, and follows density without one", async () => {
    const sizes = [undefined, "sm", "md", "lg"] as const;
    const rendered = await toggles(sizes.map((size) => ({ size })));
    const { container } = await stage(
      Button,
      sizes.map((size) => ({ size, children: text("Bold") })),
    );
    const heights = rendered.map((button) => button.getBoundingClientRect().height);
    expect(heights).toEqual([36, 28, 36, 44]);
    expect(heights).toEqual(
      parts(container, "button").map((button) => button.getBoundingClientRect().height),
    );
    const [compact] = await toggles([{}], { density: "compact" });
    expect(compact?.getBoundingClientRect().height).toBe(28);
  });
});

describe("ToggleButton with only an icon", () => {
  it("is square and named by its label when it has only an icon", async () => {
    const { container } = await stage(ToggleButton, [{ icon: Plus, label: "Pin column" }]);
    const button = part(container, "toggle-button");
    const { width, height } = button.getBoundingClientRect();
    expect(width).toBe(height);
    expect(button.getAttribute("aria-label")).toBe("Pin column");
    expect(button.dataset.iconOnly).toBe("");
    expect(button.querySelector("svg")?.getAttribute("aria-hidden")).toBe("true");
  });

  it("has a hit area of at least the minimum target", async () => {
    const [button] = await toggles([{ size: "sm" }]);
    expect(getComputedStyle(button, "::after").minHeight).toBe("24px");
    expect(button?.classList.contains("pointer-coarse:after:min-h-ui-hit")).toBe(true);
  });
});

describe("ToggleButton and its binding", () => {
  it("writes the state to the page, and follows the page", async () => {
    const onpressedchange = vi.fn();
    const { container } = await render(Bound, { onpressedchange });
    const button = part(container, "toggle-button");
    const state = container.querySelector('[data-test="state"]');
    const outside = container.querySelector<HTMLElement>('[data-test="outside"]');
    expect(state?.textContent).toBe("undefined");
    expect(button.getAttribute("aria-pressed")).toBe("false");

    button.click();
    await expect.poll(() => state?.textContent).toBe("true");
    expect(button.getAttribute("aria-pressed")).toBe("true");
    expect(onpressedchange).toHaveBeenCalledTimes(1);

    outside?.click();
    await expect.poll(() => button.getAttribute("aria-pressed")).toBe("false");
    // The page changed it, so the page is not told.
    expect(onpressedchange).toHaveBeenCalledTimes(1);
  });

  it("stays as it is when the binding refuses the change", async () => {
    const onpressedchange = vi.fn();
    const { container } = await render(Bound, { initial: true, refuse: true, onpressedchange });
    const button = part(container, "toggle-button");
    button.click();
    await expect.poll(() => onpressedchange.mock.calls).toEqual([[false, {}]]);
    expect(button.getAttribute("aria-pressed")).toBe("true");
    expect(container.querySelector('[data-test="state"]')?.textContent).toBe("true");
  });
});

describe("ToggleButton and what it is given", () => {
  it("passes other props to the button, binds it as ref, and gives parts their classes", async () => {
    const { container, refs } = await stage(
      ToggleButton,
      [
        {
          children: text("Bold"),
          icon: Plus,
          id: "bold",
          "aria-controls": "editor",
          class: "rounded-none",
          classes: { icon: "mark-icon", label: "mark-label" },
        },
      ],
      { bindRefs: true },
    );
    const button = part(container, "toggle-button");
    expect(button.id).toBe("bold");
    expect(button.getAttribute("aria-controls")).toBe("editor");
    expect(refs()).toEqual([button]);
    expect(getComputedStyle(button).borderTopLeftRadius).toBe("0px");
    expect(part(button, "toggle-button.icon").classList.contains("mark-icon")).toBe(true);
    expect(part(button, "toggle-button.label").classList.contains("mark-label")).toBe(true);
  });

  it("cannot be toggled when disabled, and keeps showing its state", async () => {
    const onpressedchange = vi.fn();
    const [button] = await toggles([{ disabled: true, pressed: true, onpressedchange }]);
    button?.focus();
    expect(document.activeElement).not.toBe(button);
    button?.click();
    expect(onpressedchange).not.toHaveBeenCalled();
    expect(button?.getAttribute("aria-pressed")).toBe("true");
  });

  it("cannot be toggled while loading, and keeps showing its state", async () => {
    const onpressedchange = vi.fn();
    const [button] = await toggles([{ loading: true, pressed: true, onpressedchange }]);
    expect(button?.getAttribute("aria-busy")).toBe("true");
    expect(button?.getAttribute("aria-disabled")).toBe("true");
    button?.focus();
    expect(document.activeElement).toBe(button);
    await userEvent.keyboard(" ");
    expect(onpressedchange).not.toHaveBeenCalled();
    expect(button?.getAttribute("aria-pressed")).toBe("true");
  });
});

describe("ToggleButton, config and development", () => {
  it("takes default props from config", async () => {
    const config = { defaults: { ToggleButton: { variant: "ghost", size: "sm" } } } as const;
    const [fromConfig, own] = await toggles([{}, { variant: "primary" }], { config });
    expect(fromConfig?.dataset.variant).toBe("ghost");
    expect(fromConfig?.getBoundingClientRect().height).toBe(28);
    expect(own?.dataset.variant).toBe("primary");
  });

  it("warns in development about a missing name and an ignored label", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(silence);
    await stage(ToggleButton, [
      { icon: Plus, label: " " },
      { children: text("Bold"), label: "Ignored" } as never,
    ]);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("ToggleButton: no name"));
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("label is ignored"));
  });
});
