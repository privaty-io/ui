import type { Component } from "svelte";
import { render } from "svelte/server";
import { describe, expect, it } from "vitest";
import { attribute, tag, tags } from "../testing/html.fixture.js";
import Page from "./tabs.fixture.svelte";
import type { PageProps } from "./tabs.fixture.js";

const PageOf = Page as unknown as Component<PageProps>;

function read(props: PageProps) {
  const { body } = render(PageOf, { props });
  const tabs = tags(body, 'data-ui="tab"');
  const panels = tags(body, 'data-ui="tab.panel"');
  return { body, tabs, panels, of: (name: string) => tabs.map((tab) => attribute(tab, name)) };
}

describe("tabs on the server", () => {
  it("writes the list and the selected panel in one render, with one tab selected", () => {
    const { body, tabs, panels, of } = read({ initial: "two" });
    expect(attribute(tag(body, 'data-ui="tabs.list"'), "role")).toBe("tablist");
    expect(of("aria-selected")).toEqual(["false", "true", "false"]);
    expect(of("tabindex")).toEqual(["-1", "0", "-1"]);
    expect(panels).toHaveLength(1);
    const [panel] = panels;
    expect(attribute(panel ?? "", "aria-labelledby")).toBe(attribute(tabs.at(1) ?? "", "id"));
    expect(of("aria-controls")).toEqual([undefined, attribute(panel ?? "", "id"), undefined]);
    // A server cannot know what the panel holds, so the panel is a stop.
    expect(attribute(panel ?? "", "tabindex")).toBe("0");
    expect(body).toContain("Panel Two");
    expect(body).not.toContain("Panel One");
    expect(tag(body, 'data-ui="tabs"')).not.toContain("data-indicator");
    // The list comes before the panel, and the tabs are inside it.
    expect(body.indexOf('role="tablist"')).toBeLessThan(body.indexOf('data-ui="tab"'));
    expect(body.lastIndexOf('data-ui="tab"')).toBeLessThan(body.indexOf('role="tabpanel"'));
  });

  it("selects the first enabled tab for no value and for one that names none", () => {
    const items = [
      { value: "one", label: "One", disabled: true },
      { value: "two", label: "Two" },
    ];
    expect(read({ items }).of("aria-selected")).toEqual(["false", "true"]);
    expect(read({ items, initial: "gone" }).of("aria-selected")).toEqual(["false", "true"]);
    expect(read({ items, initial: "one" }).of("aria-selected")).toEqual(["false", "true"]);
  });

  it("writes every panel with keepMounted, the others hidden, each linked to its tab", () => {
    const { tabs, panels, of } = read({ tabs: { keepMounted: true } });
    expect(panels.map((panel) => panel.includes(" hidden"))).toEqual([false, true, true]);
    expect(of("aria-controls")).toEqual(panels.map((panel) => attribute(panel, "id")));
    expect(panels.map((panel) => attribute(panel, "aria-labelledby"))).toEqual(
      tabs.map((tab) => attribute(tab, "id")),
    );
  });
});
