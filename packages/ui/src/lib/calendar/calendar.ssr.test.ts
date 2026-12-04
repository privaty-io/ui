import type { Component } from "svelte";
import { render } from "svelte/server";
import { describe, expect, it } from "vitest";
import { attribute, tag, tags } from "../testing/html.fixture.js";
import type { PageProps } from "./calendar.fixture.js";
import Page from "./calendar.fixture.svelte";

const PageOf = Page as unknown as Component<PageProps>;

describe("a calendar on the server", () => {
  it("draws the month of its value, with the chosen day as the tab stop", () => {
    const { body } = render(PageOf, { props: { initial: "2027-01-15" } });
    expect(attribute(tag(body, 'data-ui="calendar"'), "data-view")).toBe("2027-01");
    expect(body).toContain("January 2027");
    const chosen = tag(body, 'data-unit="2027-01-15"');
    expect([attribute(chosen, "aria-selected"), attribute(chosen, "tabindex")]).toEqual([
      "true",
      "0",
    ]);
    expect(tags(body, 'tabindex="0"').filter((cell) => cell.includes("data-unit"))).toHaveLength(1);
  });

  it("marks today only when it is told which day that is", () => {
    const told = render(PageOf, { props: {} }).body;
    expect(attribute(tag(told, 'data-unit="2026-03-18"'), "aria-current")).toBe("date");
    const untold = render(PageOf, { props: { calendar: { today: undefined } } }).body;
    expect(untold).not.toContain("aria-current");
    expect(untold).toContain('role="gridcell"');
  });

  it("writes a hidden input for each name, and two months when two are asked for", () => {
    const one = render(PageOf, {
      props: { calendar: { mode: "week", name: "week" }, initial: "2026-W10" },
    }).body;
    expect(one).toContain('<input type="hidden" name="week" value="2026-W10"');
    const two = render(PageOf, {
      props: {
        calendar: { mode: "range", months: 2, startName: "from", endName: "to" },
        initial: { start: "2026-03-30", end: null },
      },
    }).body;
    expect(tags(two, 'role="grid"')).toHaveLength(2);
    expect(two).toContain('name="from" value="2026-03-30"');
    expect(two).toContain('name="to" value=""');
  });
});
