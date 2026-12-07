import { afterEach, describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import { markup, part, px, silence, stage } from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import Fixture from "./scroll-area.fixture.svelte";
import ScrollArea from "./scroll-area.svelte";

type FixtureProps = NonNullable<Parameters<typeof render<typeof Fixture>>[1]>;

async function area(props: FixtureProps = {}): Promise<HTMLElement> {
  const { container } = await render(Fixture, { "aria-label": "Events", ...props });
  return part(container, "scroll-area");
}

function edges(element: HTMLElement): string[] {
  return ["top", "bottom", "left", "right"].filter((edge) =>
    element.hasAttribute(`data-overflow-${edge}`),
  );
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("ScrollArea", () => {
  it("scrolls on the chosen axis only", async () => {
    const vertical = getComputedStyle(await area({ wide: true }));
    expect([vertical.overflowX, vertical.overflowY]).toEqual(["hidden", "auto"]);
    const horizontal = getComputedStyle(await area({ orientation: "horizontal", wide: true }));
    expect([horizontal.overflowX, horizontal.overflowY]).toEqual(["scroll", "hidden"]);
    const both = getComputedStyle(await area({ orientation: "both", wide: true }));
    expect([both.overflowX, both.overflowY]).toEqual(["scroll", "auto"]);
  });

  it("gives its content the same room whether it overflows or not", async () => {
    const overflowing = await area({ rows: 20 });
    const fitting = await area({ rows: 2 });
    expect(overflowing.scrollHeight).toBeGreaterThan(overflowing.clientHeight);
    expect(fitting.scrollHeight).toBe(fitting.clientHeight);
    expect(overflowing.clientWidth).toBe(fitting.clientWidth);
  });
});

describe("ScrollArea and its edges", () => {
  it("says which edges have content beyond them, as it is scrolled", async () => {
    const element = await area();
    await expect.poll(() => edges(element)).toEqual(["bottom"]);
    element.scrollTop = 100;
    await expect.poll(() => edges(element)).toEqual(["top", "bottom"]);
    element.scrollTop = element.scrollHeight;
    await expect.poll(() => edges(element)).toEqual(["top"]);
  });

  it("follows its content when that grows or shrinks", async () => {
    const { container, rerender } = await render(Fixture, { "aria-label": "Events", rows: 2 });
    const element = part(container, "scroll-area");
    expect(edges(element)).toEqual([]);
    expect(element.hasAttribute("tabindex")).toBe(false);
    await rerender({ rows: 20 });
    await expect.poll(() => edges(element)).toEqual(["bottom"]);
    expect(element.tabIndex).toBe(0);
    await rerender({ rows: 2 });
    await expect.poll(() => edges(element)).toEqual([]);
    expect(element.hasAttribute("tabindex")).toBe(false);
  });

  it("marks the sides of a horizontal area, in either direction of text", async () => {
    const leftToRight = await area({ orientation: "horizontal", wide: true });
    await expect.poll(() => edges(leftToRight)).toEqual(["right"]);
    const rightToLeft = await area({ orientation: "horizontal", wide: true, dir: "rtl" });
    await expect.poll(() => edges(rightToLeft)).toEqual(["left"]);
  });

  it("fades the marked edges when asked to, with nothing to press in the way", async () => {
    const plain = await area();
    expect(getComputedStyle(plain).maskImage).toBe("none");
    expect(plain.dataset.shadows).toBeUndefined();

    const marked = await area({ shadows: true });
    await expect.poll(() => edges(marked)).toEqual(["bottom"]);
    const style = getComputedStyle(marked);
    expect(style.maskImage).toContain("linear-gradient");
    expect(style.getPropertyValue("--ui-scroll-area-fade-bottom").trim()).not.toBe("");
    expect(style.getPropertyValue("--ui-scroll-area-fade-top").trim()).toBe("");
    // The fade is a mask, so what is under it is still what the pointer finds.
    const { left, bottom } = marked.getBoundingClientRect();
    expect(marked.contains(document.elementFromPoint(left + 20, bottom - 4))).toBe(true);
    expect(document.elementFromPoint(left + 20, bottom - 4)).not.toBe(marked);
  });
});

describe("ScrollArea and the keyboard", () => {
  it("is a tab stop the keyboard can scroll when nothing inside takes focus", async () => {
    const element = await area();
    await expect.poll(() => element.tabIndex).toBe(0);
    element.focus();
    expect(document.activeElement).toBe(element);
    await userEvent.keyboard("{PageDown}");
    await expect.poll(() => element.scrollTop).toBeGreaterThan(0);
    // The ring is drawn inside the edge, where nothing around the area clips it.
    expect(getComputedStyle(element).outlineOffset).toMatch(/^-\d/u);
  });

  it("is not a tab stop when something inside takes focus, or when nothing overflows", async () => {
    const withLinks = await area({ links: true });
    const fitting = await area({ rows: 2 });
    await expect.poll(() => edges(withLinks)).toEqual(["bottom"]);
    expect(withLinks.hasAttribute("tabindex")).toBe(false);
    expect(fitting.hasAttribute("tabindex")).toBe(false);
  });

  it("stays no tab stop while the page around it takes no input, as under a modal", async () => {
    const { container } = await render(Fixture, { "aria-label": "Events", links: true });
    const element = part(container, "scroll-area");
    await expect.poll(() => edges(element)).toEqual(["bottom"]);
    container.inert = true;
    // A scroll has it measured again.
    element.scrollTop = 30;
    await expect.poll(() => edges(element)).toEqual(["top", "bottom"]);
    expect(element.hasAttribute("tabindex")).toBe(false);
  });

  it("is a named group when it has a name", async () => {
    const screen = await render(Fixture, { "aria-label": "Events" });
    await expect.element(screen.getByRole("group", { name: "Events" })).toBeInTheDocument();
  });

  it("warns in development when it is a tab stop with no name", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(silence);
    const { container } = await render(Fixture, {});
    const element = part(container, "scroll-area");
    await expect.poll(() => element.tabIndex).toBe(0);
    expect(element.hasAttribute("role")).toBe(false);
    await expect
      .poll(() => warn.mock.calls.flat().join(" "))
      .toContain("ScrollArea: it overflows with nothing focusable inside");
  });
});

describe("ScrollArea and how it is drawn", () => {
  it("has thin scrollbars in the theme's colors", async () => {
    const style = getComputedStyle(await area({ rows: 40 }));
    // Compared with an element that asks for the same by hand: the headless Firefox the tests
    // run in hides every scrollbar, whatever a page says.
    const probe = document.createElement("div");
    probe.style.scrollbarWidth = "thin";
    document.body.append(probe);
    expect(style.scrollbarWidth).toBe(getComputedStyle(probe).scrollbarWidth);
    probe.remove();
    expect(style.scrollbarColor).not.toBe("auto");
    expect(style.scrollbarGutter).toContain("stable");
  });

  it("draws its focus ring inside its edge, where nothing around it can cut it off", async () => {
    const style = getComputedStyle(await area({ rows: 40 }));
    expect(px(style.outlineOffset)).toBeLessThan(0);
    expect(px(style.outlineOffset)).toBe(-px(style.getPropertyValue("--ui-focus-width")));
  });
});

describe("ScrollArea and what it is given", () => {
  it("keeps sticky children stuck", async () => {
    const { container } = await stage(ScrollArea, [
      {
        class: "h-24",
        "aria-label": "Events",
        children: markup(
          '<div><div data-test="head" style="position: sticky; top: 0; height: 20px"></div><div style="height: 600px"></div></div>',
        ),
      },
    ]);
    const element = part(container, "scroll-area");
    const head = container.querySelector('[data-test="head"]');
    element.scrollTop = 200;
    await expect
      .poll(() => head?.getBoundingClientRect().top)
      .toBe(element.getBoundingClientRect().top);
  });

  it("passes other props and scroll handlers to the scrolling element, which is its ref", async () => {
    const onscroll = vi.fn();
    const { container, refs } = await stage(
      ScrollArea,
      [
        {
          id: "log",
          class: "h-24 bg-ui-sunken",
          "aria-label": "Log",
          onscroll,
          children: markup('<div style="height: 600px"></div>'),
        },
      ],
      { bindRefs: true },
    );
    const element = part(container, "scroll-area");
    expect(element.id).toBe("log");
    expect(refs()).toEqual([element]);
    expect(getComputedStyle(element).height).toBe("96px");
    element.scrollTop = 50;
    await expect.poll(() => onscroll.mock.calls.length).toBeGreaterThan(0);
  });
});

describe("ScrollArea and config", () => {
  it("takes default props from config", async () => {
    const { container } = await stage(
      ScrollArea,
      [{ "aria-label": "Log", children: markup("<p>Short</p>") }],
      { config: { defaults: { ScrollArea: { orientation: "both", shadows: true } } } },
    );
    const element = part(container, "scroll-area");
    expect(element.dataset.orientation).toBe("both");
    expect(element.dataset.shadows).toBe("");
  });
});
