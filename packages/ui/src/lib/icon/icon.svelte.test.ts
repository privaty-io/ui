import Calendar from "@lucide/svelte/icons/calendar";
import { afterEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import type { PartialUiConfig } from "../config/types.js";
import { replace } from "../recipes/recipe.js";
import "../testing/tailwind.css";
import type { Density } from "../types.js";
import Fixture from "./icon.fixture.svelte";
import Icon from "./icon.svelte";
import type { IconProps } from "./types.js";

interface Surroundings {
  config?: PartialUiConfig;
  density?: Density;
}

async function icons(
  props: IconProps[],
  surroundings: Surroundings = {},
): Promise<SVGSVGElement[]> {
  const { container } = await render(Fixture, { icons: props, ...surroundings });
  return [...container.querySelectorAll("svg")];
}

function computed(svg: SVGSVGElement | undefined): CSSStyleDeclaration {
  if (!svg) throw new Error("no icon was rendered");
  return getComputedStyle(svg);
}

function silence(): void {
  // Keeps an expected warning out of the test output.
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Icon", () => {
  it("renders an icon given as a component", async () => {
    const [svg] = await icons([{ icon: Calendar }]);
    expect(svg?.dataset.ui).toBe("icon");
    expect(svg?.classList.contains("lucide-calendar")).toBe(true);
  });

  it("renders an icon by its name in config", async () => {
    const [svg] = await icons([{ icon: "check" }]);
    expect(svg?.classList.contains("lucide-check")).toBe(true);
  });

  it("is hidden from assistive technology without a label", async () => {
    const [svg] = await icons([{ icon: "check" }]);
    expect(svg?.getAttribute("aria-hidden")).toBe("true");
    expect(svg?.hasAttribute("role")).toBe(false);
  });

  it("is an image with a name when given a label", async () => {
    const screen = await render(Icon, { icon: "warning", label: "Warning" });
    const image = screen.getByRole("img", { name: "Warning" });
    await expect.element(image).toBeInTheDocument();
    expect(image.element().hasAttribute("aria-hidden")).toBe(false);
  });
});

describe("Icon size and look", () => {
  it("takes the size in effect where it is used", async () => {
    const [comfortable] = await icons([{ icon: "check" }]);
    const [compact] = await icons([{ icon: "check" }], { density: "compact" });
    expect(computed(comfortable).width).toBe("16px");
    expect(computed(compact).width).toBe("14px");
    expect(comfortable?.dataset.size).toBeUndefined();
  });

  it("takes a size of its own, whatever the density", async () => {
    const [svg] = await icons([{ icon: "check", size: "lg" }], { density: "compact" });
    expect(computed(svg).width).toBe("20px");
    expect(computed(svg).height).toBe("20px");
    expect(svg?.dataset.size).toBe("lg");
  });

  it("does not shrink in a row that is too narrow", async () => {
    const [first, second] = await icons([{ icon: "check" }, { icon: "close" }]);
    expect(first?.getBoundingClientRect().width).toBe(16);
    expect(second?.getBoundingClientRect().width).toBe(16);
  });

  it("uses the current text color and the stroke token", async () => {
    const [svg] = await icons([
      { icon: "check", style: "color: rgb(1, 2, 3); --ui-icon-stroke: 3" },
      { icon: "check" },
    ]);
    expect(computed(svg).stroke).toBe("rgb(1, 2, 3)");
    expect(computed(svg).strokeWidth).toBe("3px");
  });
});

describe("Icon and what it is given", () => {
  it("passes other props to the svg and lets class win", async () => {
    const [svg] = await icons([
      { icon: "check", id: "mark", "aria-hidden": "false", class: "size-10" },
    ]);
    expect(svg?.id).toBe("mark");
    expect(svg?.getAttribute("aria-hidden")).toBe("false");
    expect(computed(svg).width).toBe("40px");
    expect(svg?.dataset.ui).toBe("icon");
  });

  it("renders nothing for an unknown name, and says so in development", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(silence);
    const found = await icons([{ icon: "nope" as never }]);
    expect(found).toHaveLength(0);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('no icon named "nope"'));
  });
});

describe("Icon and config", () => {
  it("draws a replaced icon wherever its name is used", async () => {
    const [svg] = await icons([{ icon: "close" }], { config: { icons: { close: Calendar } } });
    expect(svg?.classList.contains("lucide-calendar")).toBe(true);
  });

  it("is restyled by a recipe override, which the instance's class still beats", async () => {
    const config = { recipes: { icon: { base: "size-8", sizes: { xl: "size-12" } } } };
    const [plain, extended, own] = await icons(
      [
        { icon: "check" },
        { icon: "check", size: "xl" as never },
        { icon: "check", class: "size-2" },
      ],
      { config },
    );
    expect(computed(plain).width).toBe("32px");
    expect(computed(extended).width).toBe("48px");
    expect(computed(own).width).toBe("8px");
  });

  it("drops the library's classes for a replaced recipe key", async () => {
    const [svg] = await icons([{ icon: "check" }], {
      config: { recipes: { icon: { base: replace("size-6") } } },
    });
    expect(svg?.classList.contains("shrink-0")).toBe(false);
    expect(svg?.classList.contains("size-6")).toBe(true);
    // The fixture's row is narrower than the icon, and nothing keeps it from shrinking now.
    expect(computed(svg).height).toBe("24px");
    expect(computed(svg).width).toBe("16px");
  });
});
