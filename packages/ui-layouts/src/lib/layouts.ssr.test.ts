import type { Component } from "svelte";
import { render } from "svelte/server";
import { describe, expect, it } from "vitest";
import CenteredPage from "./centered-page/centered-page.fixture.svelte";
import type { CenteredPagePage } from "./centered-page/centered-page.fixture.js";
import Frame from "./frame/frame.fixture.svelte";
import type { FramePage } from "./frame/frame.fixture.js";
import Header from "./header/header.fixture.svelte";
import type { HeaderPage } from "./header/header.fixture.js";
import PageHeader from "./page-header/page-header.fixture.svelte";
import type { PageHeaderPage } from "./page-header/page-header.fixture.js";
import Page from "./page/page.fixture.svelte";
import type { PagePage } from "./page/page.fixture.js";
import type { ConfiguredPage } from "./testing/configured.fixture.js";
import Configured from "./testing/configured.fixture.svelte";
import { attribute, tag, tags, text } from "./testing/html.fixture.js";

// What a server writes of the frame, the bars and the scaffolds: the landmarks, the skip link
// and the heading are there before a script has run, and nothing in them waits for one.

const pages = {
  frame: Frame as unknown as Component<FramePage>,
  header: Header as unknown as Component<HeaderPage>,
  page: Page as unknown as Component<PagePage>,
  pageHeader: PageHeader as unknown as Component<PageHeaderPage>,
  centered: CenteredPage as unknown as Component<CenteredPagePage>,
  configured: Configured as unknown as Component<ConfiguredPage>,
};

const ui = (name: string): string => `data-ui="${name}"`;

describe("a frame with bars and a page, on the server", () => {
  const body = render(pages.frame, {
    props: { currentPath: "/app/stock", mainId: "content" },
  }).body;

  it("has every landmark: the banner, one main area and the content info", () => {
    const roles = ["header", "page", "footer"].map((name) =>
      attribute(tag(body, ui(name)), "role"),
    );
    expect(roles).toEqual(["banner", "main", "contentinfo"]);
    expect(tags(body, 'role="main"')).toHaveLength(1);
  });

  it("starts with the skip link, which leads to the id the page has", () => {
    const link = tag(body, ui("frame.skip-link"));
    expect([attribute(link, "href"), attribute(tag(body, ui("page")), "id")]).toEqual([
      "#content",
      "content",
    ]);
    const frame = body.indexOf(ui("frame"));
    expect(body.indexOf("<a ", frame)).toBe(body.indexOf(ui("frame.skip-link")) - 3);
  });

  it("tells what is in it the current path, and a list in the header to lie in a row", () => {
    const probe = tag(body, 'data-test="nav"');
    expect([attribute(probe, "data-path"), attribute(probe, "data-orientation")]).toEqual([
      "/app/stock",
      "horizontal",
    ]);
  });

  it("says how the page scrolls, which is what the frame's height goes by", () => {
    expect(attribute(tag(body, ui("page")), "data-scroll")).toBe("content");
    const whole = render(pages.frame, { props: { scroll: "page" } }).body;
    expect(attribute(tag(whole, ui("page")), "data-scroll")).toBe("page");
    // Nothing of the page is a tab stop, or measured, before a script has run.
    expect(attribute(tag(body, ui("page")), "tabindex")).toBeUndefined();
  });
});

describe("a header on the server", () => {
  it("is written in the order of a header with room, with no form yet", () => {
    const body = render(pages.header, {
      props: {
        description: "Stock",
        homeHref: "/",
        leading: true,
        content: "10rem",
        actions: true,
        themeToggle: true,
      },
    }).body;
    const order = ["leading", "brand", "title", "description", "content", "actions"];
    const places = order.map((name) => body.indexOf(ui(`header.${name}`)));
    expect(places.toSorted((a, b) => a - b)).toEqual(places);
    expect(places.every((place) => place > -1)).toBe(true);
    const header = tag(body, ui("header"));
    expect([attribute(header, "data-form"), attribute(header, "data-wrapped")]).toEqual([
      undefined,
      undefined,
    ]);
    const brand = tag(body, ui("header.brand"));
    expect([brand.startsWith("<a "), attribute(brand, "href")]).toEqual([true, "/"]);
    expect(body.indexOf(ui("theme-toggle"))).toBeGreaterThan(body.indexOf('data-test="act"'));
  });
});

describe("the scaffolds on the server", () => {
  it("write a page with its heading, which names the main area", () => {
    const body = render(pages.page, {
      props: { title: "Inventory", description: "In the cellar" },
    }).body;
    const title = tag(body, ui("page-header.title"));
    expect(title.startsWith("<h1 ")).toBe(true);
    expect(attribute(tag(body, ui("page")), "aria-labelledby")).toBe(attribute(title, "id"));
    expect(text(body)).toContain("Inventory In the cellar");
    const bare = render(pages.page, { props: { bare: true } }).body;
    expect(tag(bare, ui("page"))).toMatch(/^<div .*role="main".*data-bare=""/u);
  });

  it("write a page header with its back link, named, and nothing measured", () => {
    const body = render(pages.pageHeader, { props: { backHref: "/orders", actions: true } }).body;
    const back = tag(body, ui("page-header.back"));
    expect([attribute(back, "href"), attribute(back, "aria-label")]).toEqual(["/orders", "Back"]);
    const header = tag(body, ui("page-header"));
    expect([attribute(header, "data-back"), attribute(header, "data-stacked")]).toEqual([
      "",
      undefined,
    ]);
  });

  it("write a centered page with its size, and its card as the main area with an <h1>", () => {
    const body = render(pages.centered, { props: { title: "Sign in", size: "sm" } }).body;
    expect(attribute(tag(body, ui("centered-page")), "data-size")).toBe("sm");
    const card = tag(body, ui("centered-page.card"));
    const title = tag(body, ui("tile-header.title"));
    expect([attribute(card, "role"), attribute(card, "id"), title.startsWith("<h1 ")]).toEqual([
      "main",
      "main",
      true,
    ]);
    expect(attribute(card, "aria-labelledby")).toBe(attribute(title, "id"));
  });
});

/** The classes of the page header's title in some markup. */
function titleClasses(body: string): string {
  const [, before, after] =
    /<h1[^>]*class="([^"]*)"[^>]*data-ui="page-header\.title"|<h1[^>]*data-ui="page-header\.title"[^>]*class="([^"]*)"/u.exec(
      body,
    ) ?? [];
  return before ?? after ?? "";
}

// What a project sets once for all of its pages, through the one config of the family.
describe("the layouts inside a config", () => {
  const config: ConfiguredPage["config"] = {
    labels: { pageHeader: { back: "Tilbage" } },
    defaults: {
      Frame: { mainId: "content", skipLink: false },
      Header: { themeToggle: true },
      Page: { scroll: "page" },
      CenteredPage: { size: "lg" },
    },
    recipes: { pageHeader: { parts: { title: "italic" } } },
  };

  it("take their labels and their default props from it", () => {
    const body = render(pages.configured, { props: { config } }).body;
    const page = tag(body, ui("page"));
    expect([
      attribute(tag(body, ui("page-header.back")), "aria-label"),
      body.includes(ui("frame.skip-link")),
      attribute(page, "id"),
      attribute(page, "data-scroll"),
      body.includes(ui("theme-toggle")),
    ]).toEqual(["Tilbage", false, "content", "page", true]);
    const centered = render(pages.configured, { props: { config, centered: true } }).body;
    expect(attribute(tag(centered, ui("centered-page")), "data-size")).toBe("lg");
  });

  it("take a class for a part from its recipes, beside the package's own", () => {
    const plain = titleClasses(render(pages.configured, { props: {} }).body);
    const set = titleClasses(render(pages.configured, { props: { config } }).body);
    expect([plain.includes("font-ui-strong"), plain.includes("italic")]).toEqual([true, false]);
    expect([set.includes("font-ui-strong"), set.includes("italic")]).toEqual([true, true]);
  });

  it("say what the navigation context is where nothing has set one", () => {
    const body = render(pages.configured, { props: {} }).body;
    const outside = tag(body, 'data-test="outside"');
    expect([
      attribute(outside, "data-path"),
      attribute(outside, "data-orientation"),
      attribute(outside, "data-collapsed"),
    ]).toEqual(["none", "vertical", "false"]);
  });
});
