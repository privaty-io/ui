import type { Component } from "svelte";
import { render } from "svelte/server";
import { describe, expect, it } from "vitest";
import type { PageProps } from "../segments/segmented.fixture.js";
import Page from "../segments/segmented.fixture.svelte";
import { attribute, tag, tags } from "../testing/html.fixture.js";

const PageOf = Page as unknown as Component<PageProps>;

describe("a date input on the server", () => {
  it("writes the date in the order of its locale, with one tab stop", () => {
    const { body } = render(PageOf, {
      props: { control: { name: "born" }, initial: "2026-03-07", locale: "en-US" },
    });
    const segments = tags(body, 'role="spinbutton"');
    expect(segments.map((segment) => attribute(segment, "data-segment"))).toEqual([
      "month",
      "day",
      "year",
    ]);
    expect(segments.map((segment) => attribute(segment, "tabindex"))).toEqual(["0", "-1", "-1"]);
    expect(body).toMatch(/data-segment="month"[^>]*>03<.*>\/<.*>07<.*>2026</su);
    expect(attribute(segments.at(0) ?? "", "aria-valuetext")).toBe("March");
    // Nothing can be typed into it before the page can take it.
    expect(body).not.toContain("contenteditable");
    expect(body).toContain('<input type="hidden" name="born" value="2026-03-07"');
    expect(attribute(tag(body, 'data-ui="date-input"'), "data-filled")).toBe("");
  });

  it("writes placeholders for a date it does not have, and a time on the hours it is given", () => {
    const empty = render(PageOf, { props: { locale: "da" } }).body;
    expect(tags(empty, "data-placeholder")).toHaveLength(3);
    expect(attribute(tag(empty, 'data-ui="date-input"'), "data-filled")).toBeUndefined();
    const time = render(PageOf, {
      props: { kind: "time", control: { hourCycle: 12 }, initial: "15:45", locale: "en-US" },
    }).body;
    const segments = tags(time, 'role="spinbutton"');
    expect(segments.map((segment) => attribute(segment, "data-segment"))).toEqual([
      "hour",
      "minute",
      "day-period",
    ]);
    expect(time).toMatch(/>03<.*>45<.*>PM</su);
    expect(attribute(segments.at(0) ?? "", "aria-valuetext")).toBe("3 PM");
  });
});
