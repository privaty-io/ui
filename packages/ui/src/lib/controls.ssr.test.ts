import { render } from "svelte/server";
import { describe, expect, it } from "vitest";
import Amount from "./number-input/number-input-bound.fixture.svelte";
import PasswordInput from "./password-input/password-input.svelte";
import SearchInput from "./search-input/search-input.svelte";
import { attribute, tag } from "./testing/html.fixture.js";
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
