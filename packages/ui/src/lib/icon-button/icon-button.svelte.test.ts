import Plus from "@lucide/svelte/icons/plus";
import { afterEach, describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";
import Button from "../button/button.svelte";
import { part, parts, silence, stage, type Surroundings, text } from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import IconButton from "./icon-button.svelte";
import type { IconButtonProps } from "./types.js";

async function iconButtons(
  instances: Partial<IconButtonProps>[],
  surroundings?: Surroundings,
): Promise<HTMLElement[]> {
  const props = instances.map((instance) => ({ icon: Plus, label: "Add row", ...instance }));
  const { container } = await stage(IconButton, props, surroundings);
  return parts(container, "icon-button");
}

function box(element: Element | undefined): DOMRect {
  if (!element) throw new Error("no button was rendered");
  return element.getBoundingClientRect();
}

function look(element: Element): string {
  const { backgroundColor, borderTopColor, color } = getComputedStyle(element);
  return [backgroundColor, borderTopColor, color].join("|");
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("IconButton", () => {
  it("is a square button named by its label, with the icon hidden", async () => {
    const [button] = await iconButtons([{}]);
    expect(button?.tagName).toBe("BUTTON");
    expect(button.getAttribute("type")).toBe("button");
    expect(button?.getAttribute("aria-label")).toBe("Add row");
    expect(box(button).width).toBe(box(button).height);
    expect(button?.querySelector("svg")?.getAttribute("aria-hidden")).toBe("true");
    expect(button?.textContent.trim()).toBe("");
  });

  it("has one name for assistive technology", async () => {
    const { getByRole } = await stage(IconButton, [{ icon: Plus, label: "Add row" }]);
    await expect.element(getByRole("button", { name: "Add row", exact: true })).toBeInTheDocument();
  });

  it("is a ghost button in the neutral tone by default", async () => {
    const [button] = await iconButtons([{}]);
    expect(button?.dataset.variant).toBe("ghost");
    expect(button?.dataset.tone).toBe("neutral");
    expect(button?.dataset.size).toBeUndefined();
  });

  it("is as tall as a button of the same size, and follows density without one", async () => {
    const sizes = [undefined, "sm", "md", "lg"] as const;
    const icon = await iconButtons(sizes.map((size) => ({ size })));
    const { container } = await stage(
      Button,
      sizes.map((size) => ({ size, children: text("Save") })),
    );
    const plain = parts(container, "button");
    expect(icon.map((button) => box(button).height)).toEqual([36, 28, 36, 44]);
    expect(icon.map((button) => box(button).height)).toEqual(
      plain.map((button) => box(button).height),
    );
    const [compact] = await iconButtons([{}], { density: "compact" });
    expect(box(compact).height).toBe(28);
    expect(box(compact).width).toBe(28);
  });
});

describe("IconButton in each variant", () => {
  it("takes its look from the button recipe, a project's variant included", async () => {
    const config = { recipes: { button: { variants: { quiet: "bg-ui-positive" } } } };
    const [primary, secondary, ghost, critical, quiet] = await iconButtons(
      [
        { variant: "primary" },
        { variant: "secondary" },
        { variant: "ghost" },
        { variant: "primary", tone: "critical" },
        { variant: "quiet" as never },
      ],
      { config },
    );
    const { container } = await stage(Button, [
      { variant: "primary", children: text("Save") },
      { variant: "secondary", children: text("Save") },
    ]);
    const [plainPrimary, plainSecondary] = parts(container, "button");
    expect(look(primary)).toBe(look(plainPrimary));
    expect(look(secondary)).toBe(look(plainSecondary));
    expect(
      new Set([primary, secondary, ghost, critical, quiet].map((button) => look(button))).size,
    ).toBe(5);
    // Forced colors keeps borders, so every variant has one.
    for (const button of [primary, secondary, ghost]) {
      expect(getComputedStyle(button).borderTopWidth).toBe("1px");
    }
  });

  it("has a hit area of at least the minimum target at every size", async () => {
    const rendered = await iconButtons([{ size: "sm" }, { size: "md" }, { size: "lg" }]);
    for (const button of rendered) {
      const area = getComputedStyle(button, "::after");
      expect(area.minHeight).toBe("24px");
      expect(area.minWidth).toBe("24px");
      expect(button.classList.contains("pointer-coarse:after:min-h-ui-hit")).toBe(true);
      expect(button.classList.contains("pointer-coarse:after:min-w-ui-hit")).toBe(true);
    }
  });
});

describe("IconButton and what it is given", () => {
  it("passes other props and handlers to the button, and binds it as ref", async () => {
    const onclick = vi.fn();
    const { container, refs } = await stage(
      IconButton,
      [{ icon: Plus, label: "Add row", id: "add", "aria-expanded": false, onclick }],
      { bindRefs: true },
    );
    const button = part(container, "icon-button");
    expect(button.id).toBe("add");
    expect(button.getAttribute("aria-expanded")).toBe("false");
    expect(refs()).toEqual([button]);
    button.focus();
    await userEvent.keyboard("{Enter}");
    expect(onclick).toHaveBeenCalledTimes(1);
  });

  it("lets what is spread onto it set its name and its data-ui", async () => {
    const { container } = await stage(IconButton, [
      { icon: Plus, label: "Add row", "aria-label": "Close dialog", "data-ui": "close" },
    ]);
    const button = container.querySelector("button");
    expect(button?.getAttribute("aria-label")).toBe("Close dialog");
    expect(button?.dataset.ui).toBe("close");
  });

  it("lets class win over the recipe and gives the icon its classes", async () => {
    const [button] = await iconButtons([{ class: "rounded-full", classes: { icon: "mark" } }]);
    expect(getComputedStyle(button).borderTopLeftRadius).not.toBe("6px");
    expect(part(button, "icon-button.icon").classList.contains("mark")).toBe(true);
  });
});

describe("IconButton that is disabled or busy", () => {
  it("cannot be focused or pressed when disabled", async () => {
    const onclick = vi.fn();
    const [button] = await iconButtons([{ disabled: true, onclick }]);
    button?.focus();
    expect(document.activeElement).not.toBe(button);
    button?.click();
    expect(onclick).not.toHaveBeenCalled();
  });

  it("is busy like a button while loading, and keeps its size", async () => {
    const onclick = vi.fn();
    const [idle, loading] = await iconButtons([{}, { loading: true, onclick }]);
    expect(loading?.getAttribute("aria-busy")).toBe("true");
    expect(loading?.getAttribute("aria-disabled")).toBe("true");
    expect(loading?.getAttribute("aria-label")).toBe("Add row");
    expect(box(loading).width).toBe(box(idle).width);
    expect(box(loading).height).toBe(box(idle).height);
    expect(loading?.querySelector('[data-ui="icon-button.spinner"]')).not.toBeNull();
    expect(loading?.querySelector('[data-ui="icon-button.icon"]')).toBeNull();
    loading?.click();
    expect(onclick).not.toHaveBeenCalled();
  });

  it("is busy while a promise its handler returned is pending", async () => {
    const action = Promise.withResolvers<void>();
    const onclick = vi.fn(() => action.promise);
    const [button] = await iconButtons([{ onclick }]);
    button?.click();
    button?.click();
    await expect.poll(() => button?.getAttribute("aria-busy")).toBe("true");
    expect(onclick).toHaveBeenCalledTimes(1);
    action.resolve();
    await expect.poll(() => button?.hasAttribute("aria-busy")).toBe(false);
  });
});

describe("IconButton, development and config", () => {
  it("warns in development when its label is empty", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(silence);
    await iconButtons([{ label: " " }]);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("IconButton: the label is empty"));
  });

  it("takes default props from config", async () => {
    const config = { defaults: { IconButton: { variant: "secondary", size: "lg" } } } as const;
    const [fromConfig, own] = await iconButtons([{}, { variant: "primary" }], { config });
    expect(fromConfig?.dataset.variant).toBe("secondary");
    expect(box(fromConfig).height).toBe(44);
    expect(own?.dataset.variant).toBe("primary");
  });
});
