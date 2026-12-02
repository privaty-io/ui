import Plus from "@lucide/svelte/icons/plus";
import { describe, expect, it } from "vitest";
import { part, parts, stage, type Surroundings, text } from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import Badge from "./badge.svelte";
import type { BadgeProps } from "./types.js";

const tones = ["neutral", "accent", "info", "positive", "warning", "critical"] as const;

async function badges(
  instances: Partial<BadgeProps>[],
  surroundings?: Surroundings,
): Promise<HTMLElement[]> {
  const props = instances.map((instance) => Object.assign({ children: text("Paid") }, instance));
  const { container } = await stage(Badge, props, surroundings);
  return parts(container, "badge");
}

function look(element: Element): string {
  const { backgroundColor, borderTopColor, color } = getComputedStyle(element);
  return [backgroundColor, borderTopColor, color].join("|");
}

describe("Badge", () => {
  it("is a span with its text, soft and neutral at the middle size by default", async () => {
    const [badge] = await badges([{}]);
    expect(badge.tagName).toBe("SPAN");
    expect(badge.textContent.trim()).toBe("Paid");
    expect(badge.dataset.variant).toBe("soft");
    expect(badge.dataset.tone).toBe("neutral");
    expect(badge.dataset.size).toBe("md");
    expect(badge.hasAttribute("role")).toBe(false);
  });

  it("gives every tone a look of its own in every filled or outlined variant", async () => {
    for (const variant of ["soft", "solid", "outline"] as const) {
      // oxlint-disable-next-line no-await-in-loop -- one render at a time, each replaces the last
      const rendered = await badges(tones.map((tone) => ({ tone, variant })));
      const looks = new Set(rendered.map((badge) => look(badge)));
      // Neutral and accent are the same ink in the default theme.
      expect(looks.size, variant).toBeGreaterThanOrEqual(5);
      for (const badge of rendered) expect(getComputedStyle(badge).borderTopWidth).toBe("1px");
    }
  });

  it("differs between the variants of one tone", async () => {
    const rendered = await badges([
      { tone: "info", variant: "soft" },
      { tone: "info", variant: "solid" },
      { tone: "info", variant: "outline" },
    ]);
    expect(new Set(rendered.map((badge) => look(badge))).size).toBe(3);
    const [, , outline] = rendered;
    expect(getComputedStyle(outline).backgroundColor).toBe("rgba(0, 0, 0, 0)");
    expect(getComputedStyle(outline).borderTopColor).not.toBe("rgba(0, 0, 0, 0)");
  });

  it("keeps its text on one line and has nothing to press", async () => {
    const [badge] = await badges([{ children: text("Waiting for a second approval") }], {
      class: "w-10",
    });
    expect(getComputedStyle(badge).whiteSpace).toBe("nowrap");
    expect(badge.getBoundingClientRect().width).toBeGreaterThan(40);
    expect(getComputedStyle(badge).cursor).not.toBe("pointer");
  });
});

describe("a dot Badge", () => {
  it("is a dot in the tone before plain text, with no box around it", async () => {
    const [dotted, plain] = await badges([
      { variant: "dot", tone: "positive", icon: Plus },
      { tone: "positive", variant: "solid" },
    ]);
    const dot = part(dotted, "badge.dot");
    const style = getComputedStyle(dotted);
    expect(dot.getAttribute("aria-hidden")).toBe("true");
    expect(dot.nextElementSibling).toBe(part(dotted, "badge.label"));
    expect(getComputedStyle(dot).borderTopColor).toBe(getComputedStyle(plain).backgroundColor);
    expect(dot.getBoundingClientRect().width).toBeGreaterThan(4);
    expect(style.backgroundColor).toBe("rgba(0, 0, 0, 0)");
    expect(style.borderTopWidth).toBe("0px");
    expect(style.paddingLeft).toBe("0px");
    // The dot is the mark, so an icon is left out.
    expect(dotted.querySelector("svg")).toBeNull();
  });
});

describe("Badge sizes and its icon", () => {
  it("has three sizes that do not follow density", async () => {
    const [small, medium, large] = await badges([{ size: "sm" }, { size: "md" }, { size: "lg" }], {
      density: "compact",
    });
    const heights = [small, medium, large].map((badge) => badge.getBoundingClientRect().height);
    expect(heights[0]).toBeLessThan(heights[1]);
    expect(heights[1]).toBeLessThan(heights[2]);
    const [comfortable] = await badges([{ size: "md" }]);
    expect(comfortable.getBoundingClientRect().height).toBe(heights[1]);
  });

  it("hides its icon from assistive technology and sizes it with the badge", async () => {
    const [medium, large] = await badges([
      { icon: Plus, size: "md" },
      { icon: Plus, size: "lg" },
    ]);
    const icons = [medium, large].map((badge) => part(badge, "badge.icon").querySelector("svg"));
    expect(icons.map((icon) => icon?.getAttribute("aria-hidden"))).toEqual(["true", "true"]);
    expect(icons.map((icon) => icon?.getBoundingClientRect().width)).toEqual([12, 14]);
  });
});

describe("Badge and what it is given", () => {
  it("renders a tone the project added, in every variant", async () => {
    const brand =
      "[--ui-badge-solid:rgb(1,2,3)] [--ui-badge-on-solid:rgb(4,5,6)] [--ui-badge-soft:rgb(7,8,9)] [--ui-badge-on-soft:rgb(10,11,12)] [--ui-badge-line:rgb(13,14,15)]";
    const [soft, solid, outline, dotted] = await badges(
      [
        { tone: "brand" as never, variant: "soft" },
        { tone: "brand" as never, variant: "solid" },
        { tone: "brand" as never, variant: "outline" },
        { tone: "brand" as never, variant: "dot" },
      ],
      { config: { recipes: { badge: { tones: { brand } } } } },
    );
    expect(getComputedStyle(soft).backgroundColor).toBe("rgb(7, 8, 9)");
    expect(getComputedStyle(soft).color).toBe("rgb(10, 11, 12)");
    expect(getComputedStyle(solid).backgroundColor).toBe("rgb(1, 2, 3)");
    expect(getComputedStyle(solid).color).toBe("rgb(4, 5, 6)");
    expect(getComputedStyle(outline).borderTopColor).toBe("rgb(13, 14, 15)");
    expect(getComputedStyle(part(dotted, "badge.dot")).borderTopColor).toBe("rgb(1, 2, 3)");
  });

  it("takes its colors and its radius from its tokens on one instance", async () => {
    const [badge] = await badges([
      { style: "--ui-badge-soft: rgb(1, 2, 3); --ui-badge-radius: 999px" },
    ]);
    expect(getComputedStyle(badge).backgroundColor).toBe("rgb(1, 2, 3)");
    expect(getComputedStyle(badge).borderTopLeftRadius).toBe("999px");
  });
});

describe("Badge, its props and config", () => {
  it("passes other props to its root, binds it as ref, and gives parts their classes", async () => {
    const { container, refs } = await stage(
      Badge,
      [
        {
          children: text("Paid"),
          icon: Plus,
          id: "status",
          class: "uppercase",
          classes: { icon: "mark-icon", label: "mark-label" },
        },
      ],
      { bindRefs: true },
    );
    const badge = part(container, "badge");
    expect(badge.id).toBe("status");
    expect(refs()).toEqual([badge]);
    expect(getComputedStyle(badge).textTransform).toBe("uppercase");
    expect(part(badge, "badge.icon").classList.contains("mark-icon")).toBe(true);
    expect(part(badge, "badge.label").classList.contains("mark-label")).toBe(true);
  });

  it("takes default props from config", async () => {
    const config = {
      defaults: { Badge: { tone: "info", variant: "outline", size: "lg" } },
    } as const;
    const [fromConfig, own] = await badges([{}, { tone: "critical" }], { config });
    expect(fromConfig.dataset.tone).toBe("info");
    expect(fromConfig.dataset.variant).toBe("outline");
    expect(fromConfig.dataset.size).toBe("lg");
    expect(own.dataset.tone).toBe("critical");
  });
});
