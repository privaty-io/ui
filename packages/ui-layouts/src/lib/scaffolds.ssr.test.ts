import type { PartialUiConfig } from "@privaty/ui";
import type { Component } from "svelte";
import { render } from "svelte/server";
import { describe, expect, it } from "vitest";
import type { ListDetailPagePage } from "./list-detail-page/list-detail-page.fixture.js";
import ListDetail from "./list-detail-page/list-detail-page.fixture.svelte";
import type { SidebarPagePage } from "./sidebar-page/sidebar-page.fixture.js";
import Sidebar from "./sidebar-page/sidebar-page.fixture.svelte";
import { attribute, classesOf, tag, tags, text } from "./testing/html.fixture.js";

// What a server writes of the scaffolds with more than one pane. It does not know the
// viewport: its markup holds both arrangements, and a style shows the one that fits.

const sidebar = (props: SidebarPagePage = {}): string =>
  render(Sidebar as unknown as Component<SidebarPagePage>, { props }).body;
const panes = (props: ListDetailPagePage = {}): string =>
  render(ListDetail as unknown as Component<ListDetailPagePage>, { props }).body;
const part = (html: string, name: string): string => tag(html, `data-ui="${name}"`);
const said = (element: string): (string | undefined)[] => [
  attribute(element, "data-show-on"),
  attribute(element, "aria-label"),
  attribute(element, "aria-expanded"),
];

describe("a page with a sidebar in a server's markup", () => {
  it("has the sidebar in the flow and the compact bar, and a style for each", () => {
    const html = sidebar();
    expect(part(html, "sidebar-page.sidebar")).not.toBe("");
    expect(part(html, "sidebar-page.bar")).not.toBe("");
    // Until a script knows the viewport, the style alone takes one of them out of sight.
    expect(classesOf(html, 'data-ui="sidebar-page.sidebar"')).toContain("max-ui-compact:hidden");
    expect(classesOf(html, 'data-ui="sidebar-page.bar"')).toContain("ui-compact:hidden");
    expect([html.includes('role="dialog"'), text(html).split("Cellar").length - 1]).toEqual([
      false,
      2,
    ]);
    expect(attribute(part(html, "sidebar-page.main"), "role")).toBe("main");
    expect(attribute(part(html, "sidebar-page.main"), "id")).toBe("main");
  });

  it("has a toggle for each arrangement, which says what it does there", () => {
    const html = sidebar();
    const [built, bar] = [part(html, "sidebar-page.toggle"), part(html, "sidebar-toggle")];
    expect(said(built)).toEqual(["wide", "Collapse navigation", "true"]);
    expect(attribute(built, "aria-controls")).toBe(
      attribute(part(html, "sidebar-page.sidebar"), "id"),
    );
    expect(said(bar)).toEqual(["compact", "Open navigation", "false"]);
    expect(attribute(bar, "aria-controls")).toBeUndefined();
    // Two icons to a toggle, and one to each of the three entries.
    expect(html.split("<svg").length - 1).toBe(7);
  });
});

describe("what a page with a sidebar is told, in a server's markup", () => {
  it("is a rail from the start where the page says so", () => {
    const html = sidebar({ collapsed: true });
    expect(attribute(part(html, "sidebar-page"), "data-collapsed")).toBe("");
    expect(said(part(html, "sidebar-page.toggle"))).toEqual(["wide", "Expand navigation", "false"]);
    expect(tags(html, "data-collapsed").length).toBeGreaterThan(3);
    expect(html).toMatch(/data-test="brand"[^>]*>(?:<!--.*?-->)*C</u);
  });

  it("takes its labels, its default props and its classes from config", () => {
    const config: PartialUiConfig = {
      labels: { sidebarToggle: { open: "Menu" } },
      defaults: {
        SidebarPage: { side: "right", collapsible: false },
        SidebarToggle: { variant: "secondary" },
      },
      recipes: { sidebarPage: { parts: { main: "from-the-config" } } },
    };
    const html = sidebar({ config });
    expect(attribute(part(html, "sidebar-page"), "data-side")).toBe("right");
    expect(part(html, "sidebar-page.toggle")).toBe("");
    const bar = part(html, "sidebar-toggle");
    expect([attribute(bar, "aria-label"), attribute(bar, "data-variant")]).toEqual([
      "Menu",
      "secondary",
    ]);
    expect(html).toContain("from-the-config");
    expect(html.indexOf('data-ui="sidebar-page.main"')).toBeLessThan(
      html.indexOf('data-ui="sidebar-page.sidebar"'),
    );
  });
});

describe("a list beside a detail in a server's markup", () => {
  it("has both panes, and what the detail shows with nothing open", () => {
    const html = panes();
    const root = part(html, "list-detail-page");
    expect([attribute(root, "role"), attribute(root, "id"), attribute(root, "data-open")]).toEqual([
      "main",
      "main",
      undefined,
    ]);
    expect(part(html, "list-detail-page.list")).not.toBe("");
    expect(attribute(part(html, "list-detail-page.detail"), "aria-label")).toBe("Details");
    expect(text(html)).toContain("Nothing selected");
    expect(html).toMatch(/<h1[^>]*>(?:<!--.*?-->)*Orders/u);
  });

  it("shows the detail a page opens with, and its way back for a style to show", () => {
    const html = panes({ open: true, titled: true });
    expect(attribute(part(html, "list-detail-page"), "data-open")).toBe("");
    expect(attribute(part(html, "list-detail-page.back"), "aria-label")).toBe("Back to list");
    expect(text(html)).toContain("Order 0 in full");
    expect(html).toMatch(/<h2[^>]*>(?:<!--.*?-->)*Order 0/u);
    expect(part(html, "list-detail-page.empty")).toBe("");
  });

  it("takes its labels from config", () => {
    const config: PartialUiConfig = {
      labels: { listDetailPage: { empty: "Intet valgt", list: "Liste" } },
    };
    const html = panes({ config, listTitle: null });
    expect(text(html)).toContain("Intet valgt");
    expect(attribute(part(html, "list-detail-page.list"), "aria-label")).toBe("Liste");
  });
});
