import type { Component } from "svelte";
import { render } from "svelte/server";
import { describe, expect, it } from "vitest";
import CheckboxGroup from "./checkbox-group/checkbox-group.svelte";
import type { CheckboxGroupProps } from "./checkbox-group/types.js";
import Checkbox from "./checkbox/checkbox.svelte";
import type { OptionEntry } from "./collection/types.js";
import FieldHost from "./field/field.fixture.svelte";
import RadioGroup from "./radio-group/radio-group.svelte";
import type { RadioGroupProps } from "./radio-group/types.js";
import Switch from "./switch/switch.svelte";
import { attribute, tag, tags } from "./testing/html.fixture.js";

// What a server sends for the controls that are chosen and not typed into: the state as it is,
// and everything a browser and assistive technology go by, before any script has run.

// The groups are generic over their options, which a component type cannot say.
const Boxes = CheckboxGroup as unknown as Component<CheckboxGroupProps>;
const Radios = RadioGroup as unknown as Component<RadioGroupProps>;

const sizes: OptionEntry[] = [
  { value: "xs", label: "Extra small", disabled: true },
  "S",
  { label: "Big", options: ["L", { value: "xl", label: "XL", description: "Loose" }] },
];

function hidden(body: string): string[] {
  return tags(body, 'type="hidden"');
}

function sent(body: string): (string | undefined)[][] {
  return hidden(body).map((input) => [attribute(input, "name"), attribute(input, "value")]);
}

describe("a checkbox on the server", () => {
  it("renders its state in a native checkbox that its label names", () => {
    const props = {
      label: "Agree",
      id: "agree",
      name: "terms",
      checked: true,
      description: "Help",
    };
    const { body } = render(Checkbox, { props });
    const input = tag(body, 'data-ui="checkbox.input"');
    expect(attribute(input, "type")).toBe("checkbox");
    expect(attribute(input, "checked")).toBe("");
    expect(attribute(input, "name")).toBe("terms");
    expect(attribute(input, "value")).toBe("on");
    expect(attribute(input, "aria-describedby")).toBe("agree-description");
    expect(attribute(tag(body, 'data-ui="field.label"'), "for")).toBe("agree");
    expect(tag(body, 'data-ui="checkbox"')).toContain('data-filled=""');
    expect(body).toContain("<svg");
  });

  it("marks a mixed box for the stylesheet, and writes no attribute that HTML does not have", () => {
    const { body } = render(Checkbox, { props: { label: "All", indeterminate: true } });
    const input = tag(body, 'data-ui="checkbox.input"');
    expect(attribute(input, "data-indeterminate")).toBe("");
    expect(input).not.toMatch(/ (?:indeterminate|checked)=/u);
    expect(tag(body, 'data-ui="checkbox"')).toContain('data-filled=""');
  });

  it("renders an empty box for anything but true", () => {
    const { body } = render(Checkbox, { props: { label: "Agree", readonly: true } });
    const input = tag(body, 'data-ui="checkbox.input"');
    expect(input).not.toMatch(/ (?:checked|data-indeterminate|name|required)=/u);
    expect(attribute(input, "aria-readonly")).toBe("true");
    expect(tag(body, 'data-ui="checkbox"')).not.toContain("data-filled");
  });
});

describe("a switch on the server", () => {
  it("is a checkbox with the role of a switch", () => {
    const { body } = render(Switch, { props: { label: "Notify", name: "notify", checked: true } });
    const input = tag(body, 'data-ui="switch.input"');
    expect(attribute(input, "type")).toBe("checkbox");
    expect(attribute(input, "role")).toBe("switch");
    expect(attribute(input, "checked")).toBe("");
    expect(input).not.toMatch(/ aria-(?:busy|disabled)=/u);
    expect(body).not.toContain('data-ui="switch.spinner"');
  });

  it("says it is busy and shows the spinner at once when it is told it is loading", () => {
    const { body } = render(Switch, { props: { label: "Notify", loading: true } });
    const input = tag(body, 'data-ui="switch.input"');
    expect(attribute(input, "aria-busy")).toBe("true");
    expect(attribute(input, "aria-disabled")).toBe("true");
    expect(input).not.toContain(" disabled");
    expect(tag(body, 'data-ui="switch"')).toContain('data-loading=""');
    expect(body).toContain('data-ui="switch.spinner"');
  });
});

describe("a checkbox group on the server", () => {
  it("is a group that its label names, with a checkbox for each option", () => {
    const props = { label: "Size", id: "size", options: sizes, value: ["xs", "L"], required: true };
    const { body } = render(Boxes, { props });
    const root = tag(body, 'data-ui="checkbox-group"');
    const boxes = tags(body, 'data-ui="checkbox-group.input"');
    expect(attribute(root, "role")).toBe("group");
    expect(attribute(root, "aria-labelledby")).toBe("size-label");
    expect(tag(body, 'data-ui="field.label"')).not.toContain(" for=");
    expect(body).toContain('data-ui="field.required-text"');
    expect(boxes.map((box) => attribute(box, "id"))).toEqual([
      "size-0",
      "size-1",
      "size-2",
      "size-3",
    ]);
    expect(boxes.map((box) => attribute(box, "checked"))).toEqual(["", undefined, "", undefined]);
    expect(boxes.map((box) => attribute(box, "aria-disabled"))).toEqual([
      "true",
      undefined,
      undefined,
      undefined,
    ]);
    expect(attribute(boxes[3], "aria-describedby")).toBe("size-3-description");
    expect(boxes.join("")).not.toMatch(/ (?:name|disabled)=/u);
    expect(attribute(tag(body, 'data-ui="checkbox-group.group"'), "role")).toBe("group");
  });

  it("writes a hidden input for each value, and none without a name", () => {
    const props = { label: "Size", options: sizes, value: ["S", "gone"] };
    expect(sent(render(Boxes, { props }).body)).toEqual([]);
    expect(sent(render(Boxes, { props: { ...props, name: "size", form: "order" } }).body)).toEqual([
      ["size", "S"],
      ["size", "gone"],
    ]);
    expect(render(Boxes, { props: { ...props, name: "size", form: "order" } }).body).toContain(
      'form="order"',
    );
  });
});

describe("a radio group on the server", () => {
  it("is a radio group named by its label, with the chosen option checked", () => {
    const { body } = render(Radios, {
      props: { label: "Size", id: "size", options: sizes, value: "L" },
    });
    const root = tag(body, 'data-ui="radio-group"');
    const radios = tags(body, 'data-ui="radio-group.input"');
    expect(attribute(root, "role")).toBe("radiogroup");
    expect(attribute(root, "aria-labelledby")).toBe("size-label");
    expect(tag(body, 'data-ui="field.label"')).not.toContain(" for=");
    expect(radios.map((radio) => attribute(radio, "checked"))).toEqual([
      undefined,
      undefined,
      "",
      undefined,
    ]);
    expect(radios.map((radio) => attribute(radio, "aria-posinset"))).toEqual(["1", "2", "3", "4"]);
    expect(radios.map((radio) => attribute(radio, "aria-setsize"))).toEqual(["4", "4", "4", "4"]);
  });

  // Until the script runs the radios are the browser's: they exclude each other by their name,
  // and the browser picks the tab stop. The component takes both over as it mounts.
  it("leaves the tab stop to the browser, with no tab index on any radio", () => {
    const { body } = render(Radios, { props: { label: "Size", options: sizes } });
    const radios = tags(body, 'data-ui="radio-group.input"');
    expect(radios.map((radio) => attribute(radio, "tabindex"))).toEqual([
      undefined,
      undefined,
      undefined,
      undefined,
    ]);
    expect(radios.join("")).not.toContain(" checked");
  });

  it("gives the radios of a group one name, which is not the field's and which no form submits", () => {
    const { body } = render(Radios, { props: { label: "Size", options: sizes, name: "size" } });
    const radios = tags(body, 'data-ui="radio-group.input"');
    const names = radios.map((radio) => attribute(radio, "name"));
    expect(new Set(names).size).toBe(1);
    expect(names.at(0)).not.toBe("");
    expect(names).not.toContain("size");
    expect(radios.map((radio) => attribute(radio, "form"))).toEqual(["", "", "", ""]);
    expect(tags(body, 'type="hidden"').map((input) => attribute(input, "name"))).toEqual(["size"]);
  });
});

describe("the label of a field on the server", () => {
  it("names a control it cannot know with `for` and with its id both", () => {
    const { body } = render(FieldHost, { props: { label: "Notes", id: "notes", control: "div" } });
    expect(attribute(tag(body, 'data-ui="field.label"'), "for")).toBe("notes");
    expect(body).toContain('aria-labelledby="notes-label"');
  });
});

describe("a radio group in a form on the server", () => {
  it("writes its value in one hidden input, and an empty one while nothing is chosen", () => {
    const props = { label: "Size", options: sizes, name: "size" };
    expect(
      hidden(render(Radios, { props: { ...props, name: undefined, value: "S" } }).body),
    ).toEqual([]);
    expect(
      hidden(render(Radios, { props }).body).map((input) => attribute(input, "value")),
    ).toEqual([""]);
    const [chosen] = hidden(
      render(Radios, { props: { ...props, value: "gone", form: "order" } }).body,
    );
    expect(attribute(chosen, "value")).toBe("gone");
    expect(attribute(chosen, "form")).toBe("order");
  });
});
