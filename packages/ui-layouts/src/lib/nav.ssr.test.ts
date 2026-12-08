import type { Component } from "svelte";
import { render } from "svelte/server";
import { describe, expect, it } from "vitest";
import type { NavPage } from "./nav-list/nav-list.fixture.js";
import Nav from "./nav-list/nav-list.fixture.svelte";
import type { ConfiguredPage } from "./testing/configured.fixture.js";
import Configured from "./testing/configured.fixture.svelte";
import { attribute, tag, tags, text } from "./testing/html.fixture.js";

// What a server writes of the navigation. Which entry is current depends on all of them, and
// a server writes an entry before the ones after it exist: the markup is right all the same.

const page = Nav as unknown as Component<NavPage>;
const body = (props: NavPage = {}): string => render(page, { props }).body;
const marked = (html: string, name: string): string => tag(html, `data-test="${name}"`);
const current = (html: string): string[] =>
  tags(html, "aria-current=").map(
    (found) => `${attribute(found, "data-test") ?? ""}:${attribute(found, "aria-current") ?? ""}`,
  );

describe("the navigation in a server's markup", () => {
  it("marks the most specific of the entries that match, and no other", () => {
    expect(current(body({ path: "/app/inventory/42", groups: true }))).toEqual(["inventory:true"]);
    expect(current(body({ path: "/app", groups: true }))).toEqual(["overview:page"]);
    expect(current(body({ path: "/app/users/roles", groups: true }))).toEqual(["roles:page"]);
    expect(current(body({ around: "/app/orders" }))).toEqual(["orders:page"]);
    expect(current(body({}))).toEqual([]);
  });

  it("is a landmark with a list, and has drawn nothing in its first run", () => {
    const html = body({ groups: true });
    const nav = tag(html, 'data-ui="nav-list"');
    expect([nav.startsWith("<nav"), attribute(nav, "aria-label")]).toEqual([true, "Back office"]);
    expect([attribute(nav, "data-orientation"), attribute(nav, "data-variant")]).toEqual([
      "vertical",
      "ghost",
    ]);
    const survey = /<ul hidden(?:="")?>(?<held>.*?)<\/ul>/su.exec(html)?.groups?.held ?? "missing";
    expect(survey.replaceAll(/<!--.*?-->/gsu, "").trim()).toBe("");
    expect(tags(html, 'data-ui="nav-item"')).toHaveLength(8);
    expect(marked(html, "overview").startsWith("<a")).toBe(true);
    expect(marked(html, "sign-out")).toMatch(/^<button[^>]* type="button"/u);
  });

  it("lies in a row inside a header without a script", () => {
    const html = body({ header: true, path: "/app/orders" });
    expect(attribute(tag(html, 'data-ui="nav-list"'), "data-orientation")).toBe("horizontal");
    expect(
      tags(html, 'data-ui="nav-item"').map((item) => attribute(item, "data-orientation")),
    ).toEqual(["horizontal", "horizontal", "horizontal", "horizontal", "horizontal"]);
  });
});

describe("what a server writes of a group, a disabled item and a rail", () => {
  it("names a group's list by its label, and writes a disabled link as none", () => {
    const html = body({ groups: true });
    const label = tag(html, 'data-ui="nav-group.label"');
    expect(attribute(tag(html, 'data-ui="nav-group.list"'), "aria-labelledby")).toBe(
      attribute(label, "id"),
    );
    const settings = marked(html, "settings");
    expect([attribute(settings, "href"), attribute(settings, "role")]).toEqual([undefined, "link"]);
    expect(attribute(settings, "aria-disabled")).toBe("true");
  });

  it("is a rail of icons in a collapsed sidebar, with every label in the markup", () => {
    const html = body({ collapsed: true, groups: true });
    expect(attribute(marked(html, "admin"), "data-collapsed")).toBe("");
    expect(
      tags(html, 'data-ui="nav-item"').every((item) => attribute(item, "data-collapsed") === ""),
    ).toBe(true);
    expect(text(html)).toContain("Inventory");
    expect(text(html)).toContain("Admin");
  });
});

// The whole tag of the item's link, its classes included. A class may hold a `>`.
const link = (html: string): string =>
  (html.match(/<a\b(?:[^>"]|"[^"]*")*>/gu) ?? []).find((found) =>
    found.includes('data-ui="nav-item.link"'),
  ) ?? "";

describe("the navigation inside a config", () => {
  const configured = Configured as unknown as Component<ConfiguredPage>;
  const config: ConfiguredPage["config"] = {
    defaults: { NavList: { variant: "underline", size: "sm" }, NavItem: { match: "exact" } },
    recipes: { navItem: { parts: { link: "italic" } } },
  };
  it("takes its default props and a class for a part from it", () => {
    const plain = render(configured, { props: { path: "/orders/7" } }).body;
    const set = render(configured, { props: { path: "/orders/7", config } }).body;
    const [usual, own] = [tag(plain, 'data-ui="nav-list"'), tag(set, 'data-ui="nav-list"')];
    expect([attribute(usual, "data-variant"), attribute(usual, "data-size")]).toEqual([
      "ghost",
      undefined,
    ]);
    expect([attribute(own, "data-variant"), attribute(own, "data-size")]).toEqual([
      "underline",
      "sm",
    ]);
    // Compared as a prefix an item is current inside its section, and exactly it is not.
    expect([attribute(link(plain), "aria-current"), attribute(link(set), "aria-current")]).toEqual([
      "true",
      undefined,
    ]);
    expect([link(plain).includes("italic"), link(set).includes("italic")]).toEqual([false, true]);
  });
});
