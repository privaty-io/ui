import { render } from "svelte/server";
import { describe, expect, it } from "vitest";
import FieldHost from "./field/field.fixture.svelte";
import Group from "./fieldset/fieldset.fixture.svelte";
import { attribute, attributes, tag } from "./testing/html.fixture.js";
import TextInput from "./text-input/text-input.svelte";

// What a server sends for a field: it has to be named, described and in the right state, and a
// floating label has to be where it belongs, before any script has run.

describe("a text input on the server", () => {
  it("renders its value, named by its label and described by its parts", () => {
    const { body } = render(TextInput, {
      props: { label: "Email", value: "ada@example.com", error: "Wrong", description: "Work" },
    });
    const input = tag(body, 'data-ui="text-input.input"');
    const id = attribute(input, "id");
    expect(id).toBeDefined();
    expect(attribute(input, "value")).toBe("ada@example.com");
    expect(attribute(tag(body, 'data-ui="field.label"'), "for")).toBe(id);
    expect(attribute(input, "aria-describedby")).toBe(`${id}-error ${id}-description`);
    expect(body).toContain(`id="${id}-error"`);
    expect(body).toContain(`id="${id}-description"`);
    expect(tag(body, 'data-ui="text-input"')).toContain('data-filled=""');
  });

  it("gives two inputs ids of their own", () => {
    const first = render(TextInput, { props: { label: "One" } }).body;
    const { body } = render(Group);
    const ids = [...body.matchAll(/<input[^>]* id="([^"]+)"/gu)].map((match) => match[1]);
    expect(attribute(tag(first, 'data-ui="text-input.input"'), "id")).toBeDefined();
    expect(ids).toHaveLength(2);
    expect(new Set(ids).size).toBe(2);
  });
});

describe("a text input before any script has run", () => {
  it("floats the label of a field that has a value, and rests the one of an empty field", () => {
    const filled = render(TextInput, {
      props: { label: "Email", labelPlacement: "floating", value: "ada@example.com" },
    }).body;
    const empty = render(TextInput, {
      props: { label: "Email", labelPlacement: "floating", placeholder: "you@example.com" },
    }).body;
    expect(tag(filled, 'data-ui="text-input"')).toContain('data-floated=""');
    expect(tag(empty, 'data-ui="text-input"')).not.toContain("data-floated");
    expect(tag(empty, 'data-ui="text-input"')).toContain('data-label-placement="floating"');
    expect(attribute(tag(empty, 'data-ui="text-input.input"'), "placeholder")).toBe(
      "you@example.com",
    );
  });

  it("marks the root with the id the client finds the server's input by", () => {
    const { body } = render(TextInput, { props: { label: "Email", id: "email" } });
    const root = attribute(tag(body, 'data-ui="text-input"'), "data-field");
    expect(root).toBeDefined();
    expect(root).not.toBe("email");
    expect(attribute(tag(body, 'data-ui="text-input.input"'), "id")).toBe("email");
  });

  it("asks the browser whether a floating field is empty, and only a floating one", () => {
    const blank = render(TextInput, { props: { label: "Email", labelPlacement: "floating" } });
    const asked = tag(blank.body, 'data-ui="text-input.input"');
    expect(attribute(asked, "placeholder")).toBe(" ");
    expect(attribute(asked, "data-field-probe")).toBe("");
    const top = render(TextInput, { props: { label: "Email", placeholder: "" } });
    const plain = tag(top.body, 'data-ui="text-input.input"');
    expect(plain).not.toContain("placeholder");
    expect(plain).not.toContain("data-field-probe");
  });

  it("renders no attribute the browser validates by", () => {
    const { body } = render(TextInput, {
      props: { label: "Email", type: "email", required: true, maxlength: 3, value: "too long" },
    });
    const input = tag(body, 'data-ui="text-input.input"');
    expect(attribute(input, "type")).toBe("text");
    expect(attribute(input, "inputmode")).toBe("email");
    expect(attribute(input, "aria-required")).toBe("true");
    expect(input).not.toMatch(/ required[ =>]/u);
    expect(input).not.toContain("maxlength");
  });
});

describe("a field and a fieldset on the server", () => {
  it("hands the control of a Field its id, name and state", () => {
    const { body } = render(FieldHost, {
      props: { label: "Volume", control: "div", required: true, description: "Help" },
    });
    const control = tag(body, 'data-test="control"');
    const id = attribute(control, "id");
    expect(attribute(control, "aria-labelledby")).toBe(`${id}-label`);
    expect(attribute(control, "aria-describedby")).toBe(`${id}-description`);
    expect(attribute(control, "aria-required")).toBe("true");
    expect(body).toContain(`id="${id}-label"`);
    expect(attribute(tag(body, 'data-ui="field"'), "id")).toBeUndefined();
  });

  it("asks the browser about the control of a floating Field that was told nothing", () => {
    const floating = { label: "Notes", variant: "box", labelPlacement: "floating" } as const;
    const untold = render(FieldHost, { props: { ...floating, control: "textarea" } }).body;
    const told = render(FieldHost, { props: { ...floating, control: "textarea", filled: false } });
    expect(attribute(tag(untold, 'data-test="control"'), "placeholder")).toBe(" ");
    expect(attribute(tag(untold, 'data-test="control"'), "data-field-probe")).toBe("");
    expect(tag(untold, 'data-ui="field"')).not.toContain("data-floated");
    expect(tag(told.body, 'data-test="control"')).not.toContain("placeholder");
    expect(tag(told.body, 'data-test="control"')).not.toContain("data-field-probe");
  });

  it("passes a fieldset's values to the fields inside it", () => {
    const { body } = render(Group, {
      props: { outer: { disabled: true, size: "sm", labelPlacement: "floating" }, inner: {} },
    });
    const fieldset = tag(body, 'data-ui="fieldset"');
    expect(fieldset).toMatch(/ disabled[ =>]/u);
    const fields = [...attributes(body).matchAll(/<div[^>]*data-ui="text-input"[^>]*>/gu)];
    expect(fields).toHaveLength(2);
    for (const [field] of fields) {
      expect(field).toContain('data-disabled=""');
      expect(field).toContain('data-size="sm"');
      expect(field).toContain('data-label-placement="floating"');
    }
    expect(tag(body, 'data-ui="text-input.input"')).toMatch(/ disabled[ =>]/u);
  });
});
