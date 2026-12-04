import type { Component } from "svelte";
import { render } from "svelte/server";
import { describe, expect, it } from "vitest";
import { attribute, tag } from "../testing/html.fixture.js";
import Page from "./collapsible.fixture.svelte";
import type { PageProps } from "./collapsible.fixture.js";

const PageOf = Page as unknown as Component<PageProps>;

describe("a collapsible on the server", () => {
  it("is written open when it is open, with its trigger wired to its content", () => {
    const { body } = render(PageOf, { props: { initial: true } });
    const trigger = tag(body, 'data-ui="collapsible.trigger"');
    const content = tag(body, 'data-ui="collapsible.content"');
    expect(attribute(trigger, "aria-expanded")).toBe("true");
    expect(attribute(trigger, "aria-controls")).toBe(attribute(content, "id"));
    expect(attribute(content, "data-state")).toBe("open");
    expect(content).not.toContain(" hidden");
    expect(content).not.toContain("inert");
    expect(attribute(tag(body, 'data-ui="collapsible"'), "data-state")).toBe("open");
    expect(body).toContain("Line 1");
  });

  it("writes no content while closed, and hidden content with keepMounted", () => {
    const closed = render(PageOf, { props: {} }).body;
    expect(closed).not.toContain('data-ui="collapsible.content"');
    const trigger = tag(closed, 'data-ui="collapsible.trigger"');
    expect(attribute(trigger, "aria-expanded")).toBe("false");
    expect(attribute(trigger, "aria-controls")).toBeUndefined();
    const kept = render(PageOf, { props: { collapsible: { keepMounted: true } } }).body;
    const content = tag(kept, 'data-ui="collapsible.content"');
    expect(content).toContain(" hidden");
    expect(attribute(tag(kept, 'data-ui="collapsible.trigger"'), "aria-controls")).toBe(
      attribute(content, "id"),
    );
  });
});
