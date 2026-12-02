import { describe, expect, it } from "vitest";
import { part, px, stage, type Surroundings, text } from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import Kbd from "./kbd.svelte";
import type { KbdProps } from "./types.js";

async function kbd(
  props: Partial<KbdProps> = {},
  surroundings?: Surroundings,
): Promise<HTMLElement> {
  const { container } = await stage(Kbd, [{ children: text("Esc"), ...props }], surroundings);
  return part(container, "kbd");
}

describe("Kbd", () => {
  it("is a kbd element drawn as a key cap", async () => {
    const element = await kbd();
    const style = getComputedStyle(element);
    expect(element.tagName).toBe("KBD");
    expect(element.textContent.trim()).toBe("Esc");
    expect(style.borderTopWidth).toBe("1px");
    expect(style.borderTopStyle).toBe("solid");
    expect(style.backgroundColor).not.toBe("rgba(0, 0, 0, 0)");
    expect(style.fontFamily).toContain("mono");
    expect(style.whiteSpace).toBe("nowrap");
  });

  it("sits in a line of text without making the line taller", async () => {
    const { container } = await stage(Kbd, [{ children: text("Esc") }], {
      class: "text-[16px] leading-[24px]",
    });
    const line = container.querySelector('[data-test="stage"]');
    expect(line?.getBoundingClientRect().height).toBe(24);
    expect(px(getComputedStyle(part(container, "kbd")).fontSize)).toBeLessThan(16);
  });

  it("takes its border and fill from the text color, so it reads on any surface", async () => {
    const onLight = getComputedStyle(await kbd({}, { class: "text-[rgb(0,0,0)]" }));
    const light = [onLight.borderTopColor, onLight.backgroundColor];
    const onDark = getComputedStyle(await kbd({}, { class: "text-[rgb(255,255,255)]" }));
    expect(onDark.borderTopColor).not.toBe(light[0]);
    expect(onDark.backgroundColor).not.toBe(light[1]);
  });
});

describe("Kbd and what it is given", () => {
  it("reads its content as it is without a label", async () => {
    const element = await kbd();
    expect(element.querySelector('[data-ui="kbd.glyph"]')).toBeNull();
    expect(element.querySelector('[data-ui="visually-hidden"]')).toBeNull();
  });

  it("reads the label and not the glyph when it has one", async () => {
    const element = await kbd({ children: text("⌘"), label: "Command" });
    const glyph = part(element, "kbd.glyph");
    expect(glyph.getAttribute("aria-hidden")).toBe("true");
    expect(glyph.textContent).toBe("⌘");
    expect(part(element, "visually-hidden").textContent).toBe("Command");
  });

  it("passes other props to the kbd element, binds it as ref, and lets class win", async () => {
    const { container, refs } = await stage(
      Kbd,
      [{ children: text("Esc"), id: "escape", title: "Escape", class: "px-4" }],
      { bindRefs: true },
    );
    const element = part(container, "kbd");
    expect(element.id).toBe("escape");
    expect(element.title).toBe("Escape");
    expect(refs()).toEqual([element]);
    expect(getComputedStyle(element).paddingLeft).toBe("16px");
  });

  it("is restyled by a recipe override", async () => {
    const element = await kbd({}, { config: { recipes: { kbd: { base: "uppercase" } } } });
    expect(getComputedStyle(element).textTransform).toBe("uppercase");
  });
});
