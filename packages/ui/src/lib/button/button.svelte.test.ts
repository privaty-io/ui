import Plus from "@lucide/svelte/icons/plus";
import { createAttachmentKey } from "svelte/attachments";
import { afterEach, describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { part, parts, silence, stage, type Surroundings, text } from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import Button from "./button.svelte";
import type { ButtonProps } from "./types.js";

async function buttons(
  instances: Partial<ButtonProps>[],
  surroundings?: Surroundings,
): Promise<HTMLElement[]> {
  const props = instances.map((instance) => ({ children: text("Save"), ...instance }));
  const { container } = await stage(Button, props, surroundings);
  return parts(container, "button");
}

function style(element: Element | undefined, pseudo?: string): CSSStyleDeclaration {
  if (!element) throw new Error("no button was rendered");
  return getComputedStyle(element, pseudo);
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Button", () => {
  it("is a button that does not submit unless asked to", async () => {
    const [plain, submit] = await buttons([{}, { type: "submit" }]);
    expect(plain.tagName).toBe("BUTTON");
    expect(plain.getAttribute("type")).toBe("button");
    expect(submit.getAttribute("type")).toBe("submit");
    expect(plain?.textContent.trim()).toBe("Save");
  });

  it("is a quiet secondary button in the neutral tone by default", async () => {
    const [button] = await buttons([{}]);
    expect(button?.dataset.variant).toBe("secondary");
    expect(button?.dataset.tone).toBe("neutral");
    expect(button?.dataset.size).toBeUndefined();
    expect(button.dataset.loading).toBeUndefined();
  });

  it("takes its height from density, or from its own size", async () => {
    const [comfortable] = await buttons([{}]);
    const [compact, small, medium, large] = await buttons(
      [{}, { size: "sm" }, { size: "md" }, { size: "lg" }],
      { density: "compact" },
    );
    expect(style(comfortable).height).toBe("36px");
    expect(style(compact).height).toBe("28px");
    expect(style(small).height).toBe("28px");
    expect(style(medium).height).toBe("36px");
    expect(style(large).height).toBe("44px");
    expect(large?.dataset.size).toBe("lg");
  });

  it("sizes its icons with the button", async () => {
    const [small, large] = await buttons([
      { size: "sm", icon: Plus },
      { size: "lg", icon: Plus, trailingIcon: Plus },
    ]);
    expect(style(small?.querySelector("svg") ?? undefined).width).toBe("14px");
    expect(style(large?.querySelector("svg") ?? undefined).width).toBe("20px");
    expect(large?.querySelectorAll("svg")).toHaveLength(2);
  });
});

describe("Button in each variant", () => {
  it("gives every variant and tone a look of its own", async () => {
    const variants = ["primary", "secondary", "ghost", "text"] as const;
    const rendered = await buttons(
      variants.flatMap((variant) => [{ variant }, { variant, tone: "critical" as const }]),
    );
    const looks = rendered.map((button) => {
      const { backgroundColor, borderTopColor, color, textDecorationLine } = style(button);
      return [backgroundColor, borderTopColor, color, textDecorationLine].join("|");
    });
    expect(new Set(looks).size).toBe(8);
    // Forced colors keeps borders and drops backgrounds, so every variant has one.
    for (const button of rendered) expect(style(button).borderTopWidth).toBe("1px");
  });

  it("takes its height from the text around it in the text variant, whatever its size", async () => {
    const [button] = await buttons([{ variant: "text", size: "lg" }], {
      class: "text-[10px] leading-[14px]",
    });
    // A button is never a plain inline box in Chromium and WebKit: they compute inline-block.
    expect(["inline", "inline-block"]).toContain(style(button).display);
    expect(style(button).fontSize).toBe("10px");
    expect(button?.getBoundingClientRect().height).toBeLessThan(20);
    expect(style(button).textDecorationLine).toBe("underline");
  });

  it("keeps its label on one line and does not shrink", async () => {
    const [button] = await buttons([{}], { class: "flex w-4" });
    expect(style(button).whiteSpace).toBe("nowrap");
    expect(button?.getBoundingClientRect().width).toBeGreaterThan(16);
  });
});

describe("Button for every user", () => {
  it("hides its icons from assistive technology", async () => {
    const [button] = await buttons([{ icon: Plus, trailingIcon: Plus }]);
    const icons = [...(button?.querySelectorAll("svg") ?? [])];
    expect(icons.map((icon) => icon.getAttribute("aria-hidden"))).toEqual(["true", "true"]);
    expect(part(button, "button.icon")).toBeTruthy();
    expect(part(button, "button.trailing-icon")).toBeTruthy();
  });

  it("has a hit area of at least the minimum target, without growing", async () => {
    const [inText, small] = await buttons([{ variant: "text" }, { size: "sm" }]);
    expect(style(small, "::after").minHeight).toBe("24px");
    expect(style(small, "::after").minWidth).toBe("24px");
    expect(style(small).height).toBe("28px");
    // The 44 px target of a coarse pointer is the same rule behind a media query.
    expect(small?.classList.contains("pointer-coarse:after:min-h-ui-hit")).toBe(true);
    expect(small?.classList.contains("pointer-coarse:after:min-w-ui-hit")).toBe(true);
    // A button in a sentence keeps the line's height, and its hit area with it.
    expect(style(inText, "::after").display).toBe("none");
  });
});

describe("Button and what it is given", () => {
  it("passes other props and handlers to the button, and binds it as ref", async () => {
    const onclick = vi.fn();
    const onkeydown = vi.fn();
    const { container, refs } = await stage(
      Button,
      [
        {
          children: text("Save"),
          id: "save",
          name: "intent",
          value: "save",
          "aria-describedby": "hint",
          onclick,
          onkeydown,
        },
      ],
      { bindRefs: true },
    );
    const button = part(container, "button");
    expect(button.id).toBe("save");
    expect(button.getAttribute("name")).toBe("intent");
    expect(button.getAttribute("aria-describedby")).toBe("hint");
    expect(refs()).toEqual([button]);

    button.focus();
    await userEvent.keyboard("{Enter}");
    await userEvent.keyboard(" ");
    expect(onclick).toHaveBeenCalledTimes(2);
    expect(onkeydown).toHaveBeenCalledTimes(2);
  });

  it("lets class win over the recipe and gives each part its classes", async () => {
    const [button] = await buttons([
      {
        class: "h-20 rounded-none",
        icon: Plus,
        classes: { icon: "mark-icon", label: "mark-label" },
      },
    ]);
    expect(style(button).height).toBe("80px");
    expect(style(button).borderTopLeftRadius).toBe("0px");
    expect(button?.classList.contains("h-ui-control")).toBe(false);
    expect(part(button, "button.icon").classList.contains("mark-icon")).toBe(true);
    expect(part(button, "button.label").classList.contains("mark-label")).toBe(true);
  });
});

describe("Button and attachments", () => {
  // Every component spreads its other props onto one element, so this holds for all of them.
  it("runs an attachment on the button, and cleans it up when the button goes", async () => {
    const seen: string[] = [];
    const attach = (node: HTMLElement): (() => void) => {
      seen.push(`attached to ${node.tagName}`);
      return () => {
        seen.push("detached");
      };
    };
    const { unmount } = await stage(Button, [
      { children: text("Save"), [createAttachmentKey()]: attach },
    ]);
    expect(seen).toEqual(["attached to BUTTON"]);
    await unmount();
    expect(seen).toEqual(["attached to BUTTON", "detached"]);
  });
});

describe("Button that cannot be used", () => {
  it("cannot be focused or pressed when disabled", async () => {
    const onclick = vi.fn();
    const [button] = await buttons([{ disabled: true, onclick }]);
    button?.focus();
    expect(document.activeElement).not.toBe(button);
    button?.click();
    expect(onclick).not.toHaveBeenCalled();
    expect(style(button).opacity).toBe("0.5");
  });

  it("warns in development when it has no name", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(silence);
    await buttons([{ children: text("") }]);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("Button: no label"));
  });
});

describe("Button and config", () => {
  it("takes default props from config, which a prop still beats", async () => {
    const config = {
      defaults: { Button: { variant: "ghost", size: "lg", type: "submit" } },
    } as const;
    const [fromConfig, own] = await buttons([{}, { variant: "primary", size: "sm" }], { config });
    expect(fromConfig?.dataset.variant).toBe("ghost");
    expect(fromConfig?.dataset.size).toBe("lg");
    expect(fromConfig.getAttribute("type")).toBe("submit");
    expect(own?.dataset.variant).toBe("primary");
    expect(style(own).height).toBe("28px");
  });

  it("ignores a default for a prop that cannot be defaulted, and says so", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(silence);
    const config = { defaults: { Button: { disabled: true } as never } };
    const [button] = await buttons([{}], { config });
    expect(button.matches(":disabled")).toBe(false);
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining("defaults.Button.disabled is ignored"),
    );
  });

  it("renders a variant the project added to the recipe", async () => {
    const config = { recipes: { button: { variants: { quiet: "bg-ui-positive" } } } };
    const [quiet, primary] = await buttons(
      [{ variant: "quiet" as never }, { variant: "primary" }],
      { config },
    );
    expect(quiet?.dataset.variant).toBe("quiet");
    expect(style(quiet).backgroundColor).not.toBe(style(primary).backgroundColor);
    expect(style(quiet).backgroundColor).not.toBe("rgba(0, 0, 0, 0)");
  });

  it("renders an unknown variant with the base classes, and says so in development", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(silence);
    const [button] = await buttons([{ variant: "nope" as never }]);
    expect(style(button).height).toBe("36px");
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('no "variants.nope" entry'));
  });
});
