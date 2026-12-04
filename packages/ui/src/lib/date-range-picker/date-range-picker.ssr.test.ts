import type { Component } from "svelte";
import { render } from "svelte/server";
import { describe, expect, it } from "vitest";
import { attribute, tag, tags } from "../testing/html.fixture.js";
import type { PageProps } from "./date-range-picker.fixture.js";
import Page from "./date-range-picker.fixture.svelte";

const PageOf = Page as unknown as Component<PageProps>;

describe("a range picker on the server", () => {
  it("writes both dates, a hidden input for each name, and no popup", () => {
    const { body } = render(PageOf, {
      props: {
        control: { startName: "from", endName: "to" },
        initial: { start: "2026-03-07", end: null },
        open: true,
      },
    });
    const segments = tags(body, 'role="spinbutton"');
    expect(segments.map((segment) => attribute(segment, "data-segment"))).toEqual([
      "day",
      "month",
      "year",
      "day",
      "month",
      "year",
    ]);
    expect(segments.map((segment) => attribute(segment, "tabindex"))).toEqual([
      "0",
      ...Array.from({ length: 5 }, () => "-1"),
    ]);
    expect(attribute(tag(body, 'data-ui="date-range-picker.end"'), "aria-label")).toBe("End date");
    expect(body).toContain('<input type="hidden" name="from" value="2026-03-07"');
    expect(body).toContain('<input type="hidden" name="to" value=""');
    expect(attribute(tag(body, 'data-ui="date-range-picker.button"'), "aria-haspopup")).toBe(
      "dialog",
    );
    expect(body).not.toContain('data-ui="date-range-picker.popup"');
    expect(body).not.toContain('data-ui="calendar');
  });
});
