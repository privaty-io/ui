import type { Component } from "svelte";
import { render } from "svelte/server";
import { describe, expect, it } from "vitest";
import type { PageProps } from "../segments/segmented.fixture.js";
import Page from "../segments/segmented.fixture.svelte";
import { attribute, tag, tags } from "../testing/html.fixture.js";

const PageOf = Page as unknown as Component<PageProps>;

describe("the pickers on the server", () => {
  it("write the field and its button, and no popup, open or not", () => {
    const { body } = render(PageOf, {
      props: {
        kind: "date-picker",
        control: { name: "born" },
        initial: "2026-03-07",
        open: true,
      },
    });
    const button = tag(body, 'data-ui="date-picker.button"');
    expect(attribute(button, "aria-haspopup")).toBe("dialog");
    expect(attribute(button, "aria-label")).toBe("Open calendar");
    expect(body).not.toContain('data-ui="date-picker.popup"');
    expect(body).not.toContain('data-ui="calendar');
    expect(body).toContain('<input type="hidden" name="born" value="2026-03-07"');
    expect(body).toMatch(/data-segment="day"[^>]*>07<.*>03<.*>2026</su);
  });

  it.for([
    ["month-picker", "2026-03", ["month", "year"], />03<.*>\/<.*>2026</su],
    ["week-picker", "2026-W10", ["week", "year"], />Week <.*>10<.*>, <.*>2026</su],
  ] as const)("write a %s as its segments", ([kind, initial, kinds, shown]) => {
    const { body } = render(PageOf, { props: { kind, control: { name: "at" }, initial } });
    const segments = tags(body, 'role="spinbutton"');
    expect(segments.map((segment) => attribute(segment, "data-segment"))).toEqual(kinds);
    expect(body.slice(body.indexOf(`data-ui="${kind}.input"`))).toMatch(shown);
    expect(body).toContain(`<input type="hidden" name="at" value="${initial}"`);
  });

  it("write a time picker as a time input with a button that opens a list", () => {
    const props = { kind: "time-picker", control: { name: "at" }, initial: "14:30", open: true };
    const { body } = render(PageOf, { props: props as PageProps });
    const button = tag(body, 'data-ui="time-picker.button"');
    expect(attribute(button, "aria-haspopup")).toBe("listbox");
    expect(attribute(button, "aria-label")).toBe("Open time list");
    expect(body).not.toContain('data-ui="time-picker.listbox"');
    expect(body).toContain('<input type="hidden" name="at" value="14:30"');
    expect(body.slice(body.indexOf('data-ui="time-picker.input"'))).toMatch(/>14<.*>:<.*>30</su);
  });
});
