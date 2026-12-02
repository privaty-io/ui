import Plus from "@lucide/svelte/icons/plus";
import { afterEach, describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";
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
import Link from "./link.svelte";
import type { LinkProps } from "./types.js";

async function links(
  instances: Partial<LinkProps>[],
  surroundings?: Surroundings,
): Promise<HTMLElement[]> {
  const props = instances.map((instance) => ({
    href: "/reports",
    children: text("Reports"),
    ...instance,
  }));
  const { container } = await stage(Link, props, surroundings);
  return parts(container, "link");
}

function style(element: Element | undefined): CSSStyleDeclaration {
  if (!element) throw new Error("no link was rendered");
  return getComputedStyle(element);
}

const compared = [
  "height",
  "paddingLeft",
  "backgroundColor",
  "borderTopColor",
  "borderTopWidth",
  "borderTopLeftRadius",
  "color",
  "fontSize",
  "fontWeight",
] as const;

afterEach(() => {
  vi.restoreAllMocks();
  history.replaceState(null, "", location.pathname + location.search);
});

describe("Link", () => {
  it("is an anchor with the href, a text link in the neutral tone by default", async () => {
    const [link] = await links([{}]);
    expect(link?.tagName).toBe("A");
    expect(link?.getAttribute("href")).toBe("/reports");
    expect(link?.dataset.variant).toBe("text");
    expect(link?.dataset.tone).toBe("neutral");
    expect(link?.hasAttribute("role")).toBe(false);
    expect(style(link).textDecorationLine).toBe("underline");
  });

  it("looks like the matching button in every variant, tone and size", async () => {
    const variants = ["primary", "secondary", "ghost"] as const;
    const cases = variants.flatMap((variant) => [
      { variant, size: "sm" as const },
      { variant, tone: "critical" as const, size: "lg" as const },
    ]);
    const anchors = await links(cases);
    const { container } = await stage(
      Button,
      cases.map((props) => Object.assign({ children: text("Reports") }, props)),
    );
    const buttons = parts(container, "button");
    expect(anchors).toHaveLength(6);
    for (const [index, anchor] of anchors.entries()) {
      for (const property of compared) {
        expect(style(anchor)[property], `${index} ${property}`).toBe(
          style(buttons[index])[property],
        );
      }
    }
  });
});

describe("Link in a page", () => {
  it("wraps with its paragraph as a text link, and never as a button", async () => {
    const [inText, asButton] = await links(
      [
        { children: text("a long link text that has to wrap") },
        { variant: "secondary", children: text("a long link text that would wrap") },
      ],
      { class: "w-24" },
    );
    expect(style(inText).display).toBe("inline");
    expect(inText?.getClientRects().length).toBeGreaterThan(1);
    expect(style(asButton).whiteSpace).toBe("nowrap");
    expect(asButton?.getClientRects()).toHaveLength(1);
  });

  it("marks the current page, and styles it", async () => {
    const [plain, current, ghost, ghostCurrent] = await links([
      {},
      { "aria-current": "page" },
      { variant: "ghost" },
      { variant: "ghost", "aria-current": "page" },
    ]);
    expect(current?.getAttribute("aria-current")).toBe("page");
    expect(style(plain).textDecorationLine).toBe("underline");
    expect(style(current).textDecorationLine).toBe("none");
    expect(style(ghostCurrent).backgroundColor).not.toBe(style(ghost).backgroundColor);
  });

  it("is square and named by aria-label when it has only an icon", async () => {
    const [link] = await links([
      { variant: "ghost", icon: Plus, "aria-label": "New report", children: undefined },
    ]);
    const { width, height } = link.getBoundingClientRect();
    expect(link.dataset.iconOnly).toBe("");
    expect(width).toBe(height);
    expect(link?.getAttribute("aria-label")).toBe("New report");
    expect(link?.querySelector("svg")?.getAttribute("aria-hidden")).toBe("true");
  });
});

describe("Link, the keyboard and the pointer", () => {
  it("follows on Enter and not on Space", async () => {
    const [link] = await links([{ href: "#followed" }]);
    link?.focus();
    await userEvent.keyboard(" ");
    expect(location.hash).toBe("");
    await userEvent.keyboard("{Enter}");
    expect(location.hash).toBe("#followed");
  });

  it("leaves a click to the browser, modified or not", async () => {
    const prevented: boolean[] = [];
    const onclick = (event: MouseEvent): void => {
      prevented.push(event.defaultPrevented);
      event.preventDefault();
    };
    const [link] = await links([{ onclick }]);
    link?.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
    link?.dispatchEvent(
      new MouseEvent("click", { bubbles: true, cancelable: true, ctrlKey: true }),
    );
    expect(prevented).toEqual([false, false]);
  });
});

describe("Link under the pointer", () => {
  afterEach(pointerAway);

  it("answers the pointer like a button, though an anchor is never enabled", async () => {
    const [ghost, disabled] = await links([
      { variant: "ghost" },
      { variant: "ghost", disabled: true },
    ]);
    expect(style(ghost).backgroundColor).toBe("rgba(0, 0, 0, 0)");
    await userEvent.hover(ghost);
    await expect.poll(() => style(ghost).backgroundColor).not.toBe("rgba(0, 0, 0, 0)");
    await userEvent.hover(disabled, { force: true });
    expect(style(disabled).backgroundColor).toBe("rgba(0, 0, 0, 0)");
  });
});

describe("an external Link", () => {
  it("opens a new tab safely and says so, to the eye and to a screen reader", async () => {
    const { container, getByRole } = await stage(Link, [
      { href: "https://example.com", external: true, children: text("Documentation") },
    ]);
    const link = part(container, "link");
    expect(link.getAttribute("target")).toBe("_blank");
    expect(link.getAttribute("rel")).toBe("noopener noreferrer");
    expect(link.dataset.external).toBe("");
    expect(part(link, "link.trailing-icon").querySelector("svg")).not.toBeNull();
    expect(getComputedStyle(part(link, "link.external-hint")).position).toBe("absolute");
    // The hint is a box of its own, which may put a space before the comma in the computed name.
    await expect
      .element(getByRole("link", { name: /^Documentation ?, opens in a new tab$/u }))
      .toBeInTheDocument();
  });

  it("lets an explicit target and rel win, and takes the hint from config", async () => {
    const [link] = await links(
      [{ external: true, target: "docs", rel: "help", trailingIcon: Plus }],
      { config: { labels: { link: { external: "åbner i en ny fane" } } } },
    );
    expect(link.getAttribute("target")).toBe("docs");
    expect(link.getAttribute("rel")).toBe("help");
    expect(part(link, "link.external-hint").textContent).toBe(", åbner i en ny fane");
    expect(link?.querySelectorAll("svg")).toHaveLength(1);
  });

  it("has no icon when it is icon-only, and keeps the hint", async () => {
    const [link] = await links([
      {
        variant: "ghost",
        external: true,
        icon: Plus,
        "aria-label": "New report",
        children: undefined,
      },
    ]);
    expect(link?.querySelectorAll("svg")).toHaveLength(1);
    expect(link?.querySelector('[data-ui="link.external-hint"]')).not.toBeNull();
  });
});

describe("Link and what it is given", () => {
  it("passes other props and handlers to the anchor, and binds it as ref", async () => {
    const onclick = vi.fn((event: MouseEvent) => {
      event.preventDefault();
    });
    const { container, refs } = await stage(
      Link,
      [{ href: "/reports", children: text("Reports"), id: "reports", download: "", onclick }],
      { bindRefs: true },
    );
    const link = part(container, "link");
    expect(link.id).toBe("reports");
    expect(link.hasAttribute("download")).toBe(true);
    expect(refs()).toEqual([link]);
    link.click();
    expect(onclick).toHaveBeenCalledTimes(1);
  });

  it("cannot be followed or focused when disabled, and still is a link", async () => {
    const [link, enabled] = await links([{ disabled: true, variant: "secondary" }, {}]);
    expect(link?.hasAttribute("href")).toBe(false);
    expect(link?.getAttribute("role")).toBe("link");
    expect(link?.getAttribute("aria-disabled")).toBe("true");
    expect(style(link).opacity).toBe("0.5");
    link?.focus();
    expect(document.activeElement).not.toBe(link);
    enabled?.focus();
    expect(document.activeElement).toBe(enabled);
  });

  it("lets class win and gives each part its classes", async () => {
    const [link] = await links([
      { class: "no-underline", icon: Plus, classes: { icon: "mark-icon", label: "mark-label" } },
    ]);
    expect(style(link).textDecorationLine).toBe("none");
    expect(part(link, "link.icon").classList.contains("mark-icon")).toBe(true);
    expect(part(link, "link.label").classList.contains("mark-label")).toBe(true);
  });
});

describe("Link, config and development", () => {
  it("is restyled by its own recipe, which leaves buttons alone", async () => {
    const config = { recipes: { link: { base: "uppercase" } } };
    const [link] = await links([{}], { config });
    const { container } = await stage(Button, [{ children: text("Save") }], { config });
    expect(style(link).textTransform).toBe("uppercase");
    expect(style(part(container, "button")).textTransform).toBe("none");
  });

  it("takes default props from config", async () => {
    const config = { defaults: { Link: { variant: "ghost", size: "sm" } } } as const;
    const [fromConfig, own] = await links([{}, { variant: "text" }], { config });
    expect(fromConfig?.dataset.variant).toBe("ghost");
    expect(style(fromConfig).height).toBe("28px");
    expect(own?.dataset.variant).toBe("text");
  });

  it("warns in development about a missing name and an empty href", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(silence);
    await links([{ children: undefined }, { href: " " }]);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("Link: no name"));
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("Link: the href is empty"));
  });
});
