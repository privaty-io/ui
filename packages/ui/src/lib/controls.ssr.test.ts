import type { Component } from "svelte";
import { render } from "svelte/server";
import { describe, expect, it } from "vitest";
import Amount from "./number-input/number-input-bound.fixture.svelte";
import PasswordInput from "./password-input/password-input.svelte";
import SearchInput from "./search-input/search-input.svelte";
import SegmentedControl from "./segmented-control/segmented-control.svelte";
import type { SegmentedControlProps } from "./segmented-control/types.js";
import TagsInput from "./tags-input/tags-input.svelte";
import { attribute, tag, tags } from "./testing/html.fixture.js";
import Textarea from "./textarea/textarea.svelte";

// What a server sends for the controls built on a text input: the value as the user will read
// it, and everything a browser and assistive technology go by, before any script has run.

describe("a number input on the server", () => {
  it("writes the number as the locale does, and the plain number in a hidden input", () => {
    const input = { name: "amount", min: 0, max: 5000 };
    const { body } = render(Amount, { props: { locale: "da", initial: 1234.5, input } });
    const visible = tag(body, 'data-ui="number-input.input"');
    expect(attribute(visible, "value")).toBe("1.234,5");
    expect(attribute(visible, "type")).toBe("text");
    expect(attribute(visible, "role")).toBe("spinbutton");
    expect(attribute(visible, "inputmode")).toBe("decimal");
    expect(attribute(visible, "aria-valuenow")).toBe("1234.5");
    expect(attribute(visible, "aria-valuetext")).toBe("1.234,5");
    expect(attribute(visible, "aria-valuemax")).toBe("5000");
    expect(visible).not.toMatch(/ (?:name|min|max|step)=/u);
    const hidden = tag(body, 'type="hidden"');
    expect(attribute(hidden, "name")).toBe("amount");
    expect(attribute(hidden, "value")).toBe("1234.5");
    expect(tag(body, 'data-ui="number-input"')).toContain('data-filled=""');
  });

  it("renders an empty field for no number, and no hidden input without a name", () => {
    const { body } = render(Amount, { props: { initial: null } });
    const visible = tag(body, 'data-ui="number-input.input"');
    expect(attribute(visible, "value")).toBe("");
    expect(visible).not.toContain("aria-valuenow");
    expect(body).not.toContain('type="hidden"');
    expect(body).toContain('data-ui="number-input.increment"');
  });

  it("writes the same text for a format under a fixed locale as a browser does", () => {
    const formatOptions = { style: "currency", currency: "DKK" } as const;
    const { body } = render(Amount, {
      props: { locale: "da", initial: -1234.5, input: { formatOptions } },
    });
    const visible = tag(body, 'data-ui="number-input.input"');
    expect(attribute(visible, "value")).toBe("-1.234,50\u00A0kr.");
  });
});

describe("a search input on the server", () => {
  it("renders its text in a searchbox, with the search icon and the clear button", () => {
    const { body } = render(SearchInput, { props: { label: "Search", value: "oak" } });
    const input = tag(body, 'data-ui="search-input.input"');
    expect(attribute(input, "value")).toBe("oak");
    expect(attribute(input, "role")).toBe("searchbox");
    expect(attribute(input, "type")).toBe("text");
    expect(attribute(tag(body, 'data-ui="field.label"'), "for")).toBe(attribute(input, "id"));
    expect(body).toContain('data-ui="search-input.clear"');
    expect(body).toContain("<svg");
    expect(body).not.toContain('data-ui="search-input.spinner"');
  });

  it("says it is busy at once, and leaves the spinner to the delay", () => {
    const { body } = render(SearchInput, { props: { label: "Search", loading: true } });
    expect(attribute(tag(body, 'data-ui="search-input.input"'), "aria-busy")).toBe("true");
    expect(tag(body, 'data-ui="search-input"')).toContain('data-loading=""');
    expect(body).not.toContain('data-ui="search-input.spinner"');
  });
});

describe("a password input on the server", () => {
  it("renders masked, with what it is to the browser and a toggle that controls it", () => {
    const { body } = render(PasswordInput, {
      props: { label: "Password", value: "secret", autocomplete: "current-password" },
    });
    const input = tag(body, 'data-ui="password-input.input"');
    expect(attribute(input, "type")).toBe("password");
    expect(attribute(input, "autocomplete")).toBe("current-password");
    const toggle = tag(body, 'data-ui="password-input.reveal"');
    expect(attribute(toggle, "aria-pressed")).toBe("false");
    expect(attribute(toggle, "aria-controls")).toBe(attribute(input, "id"));
  });

  it("stays masked when it cannot be revealed", () => {
    const { body } = render(PasswordInput, {
      props: { label: "Password", autocomplete: "off", revealed: true, revealable: false },
    });
    expect(attribute(tag(body, 'data-ui="password-input.input"'), "type")).toBe("password");
    expect(body).not.toContain('data-ui="password-input.reveal"');
  });
});

describe("a textarea on the server", () => {
  it("renders its text and a height close to it, for a browser that script will size", () => {
    const value = "one\ntwo\nthree\nfour\nfive";
    const { body } = render(Textarea, { props: { label: "Notes", value, rows: 2, maxRows: 4 } });
    const area = tag(body, 'data-ui="textarea.input"');
    expect(body).toContain("one\ntwo\nthree\nfour\nfive</textarea>");
    expect(attribute(area, "rows")).toBe("4");
    expect(attribute(area, "style")).toContain("--textarea-rows: 2");
    expect(attribute(area, "style")).toContain("--textarea-max-rows: 4");
    expect(attribute(tag(body, 'data-ui="field.label"'), "for")).toBe(attribute(area, "id"));
  });

  it("floats its label from the start, and counts its characters", () => {
    const { body } = render(Textarea, {
      props: {
        label: "Notes",
        labelPlacement: "floating",
        value: "abc",
        counter: true,
        maxlength: 5,
      },
    });
    const root = tag(body, 'data-ui="textarea"');
    expect(root).toContain('data-floated=""');
    expect(body).toMatch(/data-ui="textarea.counter"[^>]*>\s*3 \/ 5\s*</u);
    expect(attribute(tag(body, 'data-ui="textarea.input"'), "rows")).toBe("3");
  });
});

describe("a tags input on the server", () => {
  it("renders its tags as a list beside the field that is described by them", () => {
    const props = { label: "Keywords", id: "k", name: "k", value: ["a", "b"], placeholder: "Add" };
    const { body } = render(TagsInput, { props });
    const list = tag(body, 'data-ui="tags-input.tags"');
    expect(list.startsWith("<ul")).toBe(true);
    expect(attribute(list, "role")).toBe("list");
    expect(attribute(list, "aria-label")).toBe("Entered values");
    expect(tags(body, 'data-ui="tag"')).toHaveLength(2);
    expect(
      tags(body, 'data-ui="tag.remove"').map((button) => attribute(button, "tabindex")),
    ).toEqual(["-1", "-1"]);
    const input = tag(body, 'data-ui="tags-input.input"');
    expect(attribute(input, "id")).toBe("k");
    expect(attribute(input, "name")).toBeUndefined();
    expect(attribute(input, "aria-describedby")).toBe("k-values");
    expect(attribute(input, "placeholder")).toBeUndefined();
    expect(body).toContain('<span id="k-values" class="sr-only">a, b</span>');
    expect(tag(body, 'data-ui="tags-input"')).toContain('data-filled=""');
    const sent = tags(body, 'type="hidden"').map((hidden) => attribute(hidden, "value"));
    expect(sent).toEqual(["a", "b"]);
  });

  it("renders no list, no hidden input and no clear button while it holds nothing", () => {
    const props = { label: "Keywords", name: "k", placeholder: "Add" };
    const { body } = render(TagsInput, { props });
    expect(body).not.toContain('data-ui="tags-input.tags"');
    expect(body).not.toContain('type="hidden"');
    expect(body).not.toContain('data-ui="tags-input.clear"');
    expect(attribute(tag(body, 'data-ui="tags-input.input"'), "placeholder")).toBe("Add");
    expect(tag(body, 'data-ui="tags-input"')).not.toContain("data-filled");
  });
});

describe("a tags input on the server, its states", () => {
  it("rests a floating label over an empty box, and floats it over tags", () => {
    const props = { label: "Keywords", labelPlacement: "floating" as const };
    const empty = render(TagsInput, { props }).body;
    expect(tag(empty, 'data-ui="tags-input"')).not.toContain("data-floated");
    const filled = render(TagsInput, { props: { ...props, value: ["a"] } }).body;
    expect(tag(filled, 'data-ui="tags-input"')).toContain("data-floated");
  });

  it("renders tags that cannot be removed while it is read-only or disabled", () => {
    const locked = render(TagsInput, { props: { label: "K", value: ["a"], readonly: true } }).body;
    expect(locked).not.toContain('data-ui="tag.remove"');
    expect(tag(locked, 'data-ui="tags-input.input"')).toContain("readonly");
    const off = render(TagsInput, {
      props: { label: "K", name: "k", value: ["a"], disabled: true },
    });
    expect(off.body).not.toContain('data-ui="tag.remove"');
    expect(tag(off.body, 'type="hidden"')).toContain("disabled");
  });
});

// The component is generic over its options, which a component type cannot say.
const Bar = SegmentedControl as unknown as Component<SegmentedControlProps>;

describe("a segmented control on the server", () => {
  it("renders the chosen segment marked, as the one tab stop, with nothing placed yet", () => {
    const props = { label: "Period", id: "period", name: "period", options: ["Day", "Week"] };
    const { body } = render(Bar, { props: { ...props, value: "Week" } });
    const root = tag(body, 'data-ui="segmented-control"');
    expect(attribute(root, "role")).toBe("radiogroup");
    expect(attribute(root, "aria-labelledby")).toBe("period-label");
    expect(root).not.toContain("data-indicator");
    const segments = tags(body, 'data-ui="segmented-control.segment"');
    expect(segments.map((segment) => attribute(segment, "aria-checked"))).toEqual([
      "false",
      "true",
    ]);
    expect(segments.map((segment) => attribute(segment, "tabindex"))).toEqual(["-1", "0"]);
    expect(tag(body, 'data-ui="segmented-control.control"')).not.toContain("data-scrolls");
    expect(attribute(tag(body, 'type="hidden"'), "value")).toBe("Week");
    const empty = render(Bar, { props }).body;
    expect(attribute(tag(empty, 'type="hidden"'), "value")).toBe("");
  });
});
