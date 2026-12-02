import { afterEach, describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import { markup, part, silence, stage } from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import Page from "./skip-link.fixture.svelte";
import SkipLink from "./skip-link.svelte";

type PageProps = NonNullable<Parameters<typeof render<typeof Page>>[1]>;
type Screen = Awaited<ReturnType<typeof render<typeof Page>>>;

interface Rendered {
  link: HTMLElement;
  marked: (name: string) => HTMLElement;
  rerender: Screen["rerender"];
}

async function page(props: PageProps = {}): Promise<Rendered> {
  const { container, rerender } = await render(Page, props);
  const marked = (name: string): HTMLElement => {
    const found = container.querySelector<HTMLElement>(`[data-test="${name}"]`);
    if (!found) throw new Error(`nothing marked ${name}`);
    return found;
  };
  return { link: part(container, "skip-link"), marked, rerender };
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("SkipLink", () => {
  it("is a link to the main content, with its words from config", async () => {
    const { link } = await page();
    expect(link.tagName).toBe("A");
    expect(link.getAttribute("href")).toBe("#main");
    expect(link.textContent.trim()).toBe("Skip to main content");
  });

  it("takes no room and cannot be seen until it has focus", async () => {
    const { link } = await page();
    const hidden = link.getBoundingClientRect();
    expect([hidden.width, hidden.height]).toEqual([1, 1]);
    expect(getComputedStyle(link).position).toBe("absolute");

    link.focus();
    const shown = link.getBoundingClientRect();
    const style = getComputedStyle(link);
    expect(shown.height).toBe(36);
    expect(shown.width).toBeGreaterThan(100);
    expect(style.position).toBe("fixed");
    // Above whatever the page stacks, a sticky header included.
    expect(style.zIndex).toBe("2147483647");
    expect(style.backgroundColor).not.toBe("rgba(0, 0, 0, 0)");
  });

  it("is the first stop of the keyboard on the page", async () => {
    const { link } = await page();
    await userEvent.keyboard("{Tab}");
    expect(document.activeElement).toBe(link);
    expect(link.matches(":focus-visible")).toBe(true);
    expect(getComputedStyle(link).outlineStyle).not.toBe("none");
  });
});

describe("SkipLink when it is followed", () => {
  it("moves focus to its target, and leaves the address and the history as they were", async () => {
    const { link, marked } = await page();
    const entries = history.length;
    link.focus();
    await userEvent.keyboard("{Enter}");
    expect(document.activeElement).toBe(marked("main"));
    expect(location.hash).toBe("");
    expect(history.length).toBe(entries);
  });

  it("lets Tab go on from the target, which never becomes a tab stop", async () => {
    const { link, marked } = await page();
    const main = marked("main");
    link.click();
    expect(main.getAttribute("tabindex")).toBe("-1");
    await userEvent.keyboard("{Tab}");
    expect(document.activeElement).toBe(marked("first"));
    // Focusable only for as long as it had focus.
    expect(main.hasAttribute("tabindex")).toBe(false);
  });

  it("leaves a target that takes focus by itself as it is", async () => {
    const { link, marked } = await page({ focusableTarget: true });
    link.click();
    expect(document.activeElement).toBe(marked("main"));
    marked("first").focus();
    expect(marked("main").getAttribute("tabindex")).toBe("-1");
  });

  it("leaves a modified click to the browser", async () => {
    const { link, marked } = await page({
      onclick: (event: MouseEvent) => {
        if (event.ctrlKey) event.preventDefault();
      },
    });
    link.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, ctrlKey: true }));
    expect(document.activeElement).not.toBe(marked("main"));
  });

  it("warns in development when its target is missing, and does nothing", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(silence);
    const { link } = await page({ href: "#nowhere" });
    link.focus();
    link.click();
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('no element matches "#nowhere"'));
    expect(document.activeElement).toBe(link);
    expect(location.hash).toBe("");
  });
});

describe("SkipLink and what it is given", () => {
  it("goes where href says and shows the text it is given", async () => {
    const { link, marked } = await page({
      href: "#other",
      children: markup("<span>Skip to the other place</span>"),
    });
    expect(link.textContent.trim()).toBe("Skip to the other place");
    link.click();
    expect(document.activeElement).toBe(marked("other"));
  });

  it("keeps working when the props spread onto it change", async () => {
    const { link, marked, rerender } = await page();
    await rerender({ href: "#other" });
    expect(link.getAttribute("href")).toBe("#other");
    link.click();
    expect(document.activeElement).toBe(marked("other"));
    expect(location.hash).toBe("");
  });

  it("passes other props to the anchor, binds it as ref, and lets class win", async () => {
    const { container, refs } = await stage(SkipLink, [{ id: "skip", class: "rounded-none" }], {
      bindRefs: true,
    });
    const link = part(container, "skip-link");
    expect(link.id).toBe("skip");
    expect(refs()).toEqual([link]);
    link.focus();
    expect(getComputedStyle(link).borderTopLeftRadius).toBe("0px");
  });

  it("takes its words and its default target from config", async () => {
    const { container } = await stage(SkipLink, [{}], {
      config: {
        labels: { skipLink: { label: "Gå til indhold" } },
        defaults: { SkipLink: { href: "#indhold" } },
      },
    });
    const link = part(container, "skip-link");
    expect(link.textContent.trim()).toBe("Gå til indhold");
    expect(link.getAttribute("href")).toBe("#indhold");
  });
});
