import { afterEach, describe, expect, it } from "vitest";
import "../testing/tailwind.css";

// What the stylesheet does in a real browser: themes and density as attribute scopes, overrides
// on a subtree, the top layer, and the value script reads. Runs in Chromium, Firefox and WebKit.

const hosts: HTMLElement[] = [];

function mount(html: string): HTMLElement {
  const host = document.createElement("div");
  host.innerHTML = html;
  document.body.append(host);
  hosts.push(host);
  return host;
}

function find(host: HTMLElement, id: string): HTMLElement {
  const element = host.querySelector<HTMLElement>(`[data-test="${id}"]`);
  if (!element) throw new Error(`no element marked ${id}`);
  return element;
}

/** The browser's own serialization of a color, to compare computed styles against. */
function resolved(color: string): string {
  const probe = document.createElement("div");
  probe.style.backgroundColor = color;
  document.body.append(probe);
  const value = getComputedStyle(probe).backgroundColor;
  probe.remove();
  return value;
}

function background(element: HTMLElement): string {
  return getComputedStyle(element).backgroundColor;
}

function height(element: HTMLElement): string {
  return getComputedStyle(element).height;
}

afterEach(() => {
  for (const host of hosts.splice(0)) host.remove();
  delete document.documentElement.dataset.theme;
  document.documentElement.removeAttribute("style");
});

const lightSurface = "oklch(98.5% 0.001 106.423)";
const darkSurface = "oklch(21.6% 0.006 56.043)";
const lightText = "oklch(26.8% 0.007 34.298)";
const darkText = "oklch(92.3% 0.003 48.717)";

describe("themes", () => {
  it("uses the light values under data-theme=light on the root", () => {
    document.documentElement.dataset.theme = "light";
    const host = mount(`<div data-test="a" class="bg-ui-surface text-ui-text">x</div>`);
    expect(background(find(host, "a"))).toBe(resolved(lightSurface));
    expect(getComputedStyle(find(host, "a")).color).toBe(resolved(lightText));
  });

  it("uses the dark values under data-theme=dark on the root", () => {
    document.documentElement.dataset.theme = "dark";
    const host = mount(`<div data-test="a" class="bg-ui-surface">x</div>`);
    expect(background(find(host, "a"))).toBe(resolved(darkSurface));
    expect(getComputedStyle(document.documentElement).colorScheme).toBe("dark");
  });

  it("themes a region, and a region inside a region", () => {
    document.documentElement.dataset.theme = "light";
    const host = mount(`
      <div data-theme="dark" data-test="dark">
        <div data-test="in-dark" class="bg-ui-surface">x</div>
        <div data-theme="light">
          <div data-test="in-light" class="bg-ui-surface">x</div>
        </div>
      </div>
    `);
    expect(background(find(host, "in-dark"))).toBe(resolved(darkSurface));
    expect(background(find(host, "in-light"))).toBe(resolved(lightSurface));
    // A region's text follows its own theme without a class on it.
    expect(getComputedStyle(find(host, "dark")).color).toBe(resolved(darkText));
  });

  it("paints the page with the canvas and the default text color", () => {
    document.documentElement.dataset.theme = "light";
    expect(background(document.documentElement)).toBe(resolved("oklch(94.6% 0.002 48.7)"));
    expect(getComputedStyle(document.body).color).toBe(resolved(lightText));
  });
});

describe("overriding a token", () => {
  it("reaches the utilities inside the element it is set on, and nothing outside", () => {
    document.documentElement.dataset.theme = "light";
    const host = mount(`
      <div data-test="outside" class="bg-ui-surface">x</div>
      <div style="--ui-surface: rgb(1, 2, 3)">
        <div data-test="inside" class="bg-ui-surface">x</div>
      </div>
    `);
    expect(background(find(host, "inside"))).toBe("rgb(1, 2, 3)");
    expect(background(find(host, "outside"))).toBe(resolved(lightSurface));
  });

  it("on the root restyles everything that uses it", () => {
    document.documentElement.style.setProperty("--ui-radius-control", "11px");
    const host = mount(`<div data-test="a" class="rounded-ui-control">x</div>`);
    expect(getComputedStyle(find(host, "a")).borderTopLeftRadius).toBe("11px");
  });
});

describe("density", () => {
  it("gives default-sized controls the md height, and the sm height in a compact region", () => {
    const host = mount(`
      <div data-test="comfortable" class="h-ui-control"></div>
      <div data-ui-density="compact">
        <div data-test="compact" class="h-ui-control"></div>
        <div data-test="explicit" class="h-ui-control-lg"></div>
        <div data-ui-density="comfortable">
          <div data-test="back" class="h-ui-control"></div>
        </div>
      </div>
    `);
    expect(height(find(host, "comfortable"))).toBe("36px");
    expect(height(find(host, "compact"))).toBe("28px");
    expect(height(find(host, "explicit"))).toBe("44px");
    expect(height(find(host, "back"))).toBe("36px");
  });

  it("tightens tile padding in a compact region", () => {
    const host = mount(`
      <div data-test="comfortable" class="p-ui-tile"></div>
      <div data-ui-density="compact"><div data-test="compact" class="p-ui-tile"></div></div>
    `);
    expect(getComputedStyle(find(host, "comfortable")).paddingTop).toBe("6px");
    expect(getComputedStyle(find(host, "compact")).paddingTop).toBe("4px");
  });

  it("follows a sized token overridden on the root", () => {
    document.documentElement.style.setProperty("--ui-control-height-md", "40px");
    const host = mount(`<div data-test="a" class="h-ui-control"></div>`);
    expect(height(find(host, "a"))).toBe("40px");
  });
});

describe("fonts", () => {
  it("come from the font tokens, for the page and for code", () => {
    document.documentElement.style.setProperty("--ui-font-sans", "Georgia");
    document.documentElement.style.setProperty("--ui-font-mono", "Courier");
    const host = mount(`<p data-test="text">x</p><code data-test="code">x</code>`);
    expect(getComputedStyle(find(host, "text")).fontFamily).toBe("Georgia");
    expect(getComputedStyle(find(host, "code")).fontFamily).toBe("Courier");
  });
});

describe("the top layer", () => {
  it("keeps the theme and density of the place a popover is written in", () => {
    document.documentElement.dataset.theme = "light";
    const host = mount(`
      <div data-theme="dark" data-ui-density="compact">
        <div popover="manual" data-test="popover" class="bg-ui-raised h-ui-control">x</div>
      </div>
    `);
    const popover = find(host, "popover");
    popover.showPopover();
    expect(background(popover)).toBe(resolved(darkSurface));
    expect(height(popover)).toBe("28px");
    popover.hidePopover();
  });

  it("keeps a token overridden on an ancestor", () => {
    const host = mount(`
      <div style="--ui-raised: rgb(1, 2, 3)">
        <div popover="manual" data-test="popover" class="bg-ui-raised">x</div>
      </div>
    `);
    const popover = find(host, "popover");
    popover.showPopover();
    expect(background(popover)).toBe("rgb(1, 2, 3)");
    popover.hidePopover();
  });
});

describe("the compact breakpoint", () => {
  it("is readable from script as the value the media queries use", () => {
    const value = getComputedStyle(document.documentElement)
      .getPropertyValue("--ui-compact-breakpoint")
      .trim();
    expect(value).toBe("40rem");
    expect(window.matchMedia(`(width < ${value})`).media).not.toBe("not all");
  });
});
