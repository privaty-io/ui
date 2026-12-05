import type { Component } from "svelte";
import { render } from "svelte/server";
import { describe, expect, it } from "vitest";
import type { OptionEntry } from "./collection/types.js";
import Combobox from "./combobox/combobox.svelte";
import type { ComboboxProps } from "./combobox/types.js";
import MultiSelect from "./multi-select/multi-select.svelte";
import type { MultiSelectProps } from "./multi-select/types.js";
import Select from "./select/select.svelte";
import type { SelectProps } from "./select/types.js";
import { attribute, attributes, tag, tags } from "./testing/html.fixture.js";

// What a server sends for the controls that choose from a list in a popup: the closed box with
// what is chosen, wired for a browser and for assistive technology, and no list. A layer can
// only open in a browser.

// The component is generic over its options, which a component type cannot say.
const Field = Select as unknown as Component<SelectProps>;
const Multi = MultiSelect as unknown as Component<MultiSelectProps>;
const Combo = Combobox as unknown as Component<ComboboxProps>;

const plans: OptionEntry[] = [
  { value: 1, label: "Free" },
  { label: "Paid", options: [{ value: 2, label: "Team", description: "Ten seats" }] },
];

function sent(body: string): (string | undefined)[][] {
  return tags(body, 'type="hidden"').map((input) => [
    attribute(input, "name"),
    attribute(input, "value"),
  ]);
}

describe("a select on the server", () => {
  it("renders the closed box with the label of what is chosen", () => {
    const props = { label: "Plan", id: "plan", name: "plan", options: plans, value: 2 };
    const { body } = render(Field, { props });
    const trigger = tag(body, 'data-ui="select.trigger"');
    expect(attribute(trigger, "id")).toBe("plan");
    // No button: VoiceOver reads the value of a button with the combobox role cut short. A
    // `<div>` is a tab stop of its own making, and its label names it by id.
    expect(trigger).toMatch(/^<div /u);
    expect(attribute(trigger, "tabindex")).toBe("0");
    expect(attribute(trigger, "role")).toBe("combobox");
    expect(attribute(trigger, "aria-haspopup")).toBe("listbox");
    expect(attribute(trigger, "aria-expanded")).toBe("false");
    expect(attribute(trigger, "aria-labelledby")).toBe("plan-label");
    expect(attribute(tag(body, 'data-ui="field.label"'), "for")).toBeUndefined();
    const plain = attributes(body).replaceAll(/<!--.*?-->/gu, "");
    expect(plain).toMatch(/data-ui="select\.value">\s*<span data-ui="truncate">Team<\/span>/u);
    expect(tag(body, 'data-ui="select"')).toContain('data-filled=""');
    expect(sent(body)).toEqual([["plan", "2"]]);
  });

  it("renders the placeholder and submits an empty string while nothing is chosen", () => {
    const { body } = render(Field, { props: { label: "Plan", name: "plan", options: plans } });
    expect(tag(body, 'data-ui="select.value"')).toContain('data-placeholder=""');
    expect(body).toContain("Select…");
    expect(tag(body, 'data-ui="select"')).not.toContain("data-filled");
    expect(body).not.toContain('data-ui="select.clear"');
    expect(sent(body)).toEqual([["plan", ""]]);
  });

  it("renders no list, whatever it is told about being open", () => {
    const props = { label: "Plan", id: "plan", options: plans, open: true, keepMounted: true };
    const { body } = render(Field, { props });
    expect(body).not.toContain('role="listbox"');
    expect(body).not.toContain('role="option"');
    expect(body).not.toContain("popover=");
    expect(tag(body, 'data-ui="select.trigger"')).not.toContain("aria-controls");
  });
});

describe("a select on the server, its states", () => {
  it("names a trigger that opens a search by its label and by what it shows", () => {
    const props = {
      label: "Plan",
      id: "plan",
      options: plans,
      value: 1,
      searchable: true,
      required: true,
      readonly: true,
    };
    const { body } = render(Field, { props });
    const trigger = tag(body, 'data-ui="select.trigger"');
    expect(trigger).toMatch(/^<button /u);
    expect(attribute(trigger, "type")).toBe("button");
    expect(attribute(trigger, "role")).toBeUndefined();
    expect(attribute(tag(body, 'data-ui="field.label"'), "for")).toBe("plan");
    expect(attribute(trigger, "aria-haspopup")).toBe("dialog");
    expect(attribute(trigger, "aria-labelledby")).toBe("plan-label plan-value plan-readonly");
    expect(trigger).not.toMatch(/aria-(?:required|readonly)=/u);
    expect(body).toMatch(/id="plan-readonly"[^>]*>read-only</u);
  });

  it("says what it is: disabled and not submitted, or read-only and submitted", () => {
    const off = render(Field, {
      props: { label: "Plan", name: "plan", options: plans, value: 1, disabled: true },
    }).body;
    const dead = tag(off, 'data-ui="select.trigger"');
    expect(attribute(dead, "aria-disabled")).toBe("true");
    expect(attribute(dead, "tabindex")).toBeUndefined();
    expect(tag(off, 'type="hidden"')).toContain("disabled");
    const locked = render(Field, {
      props: { label: "Plan", name: "plan", options: plans, value: 1, readonly: true },
    }).body;
    expect(attribute(tag(locked, 'data-ui="select.trigger"'), "aria-readonly")).toBe("true");
    expect(tag(locked, 'data-ui="select.trigger"')).not.toMatch(/ disabled/u);
    expect(tag(locked, 'type="hidden"')).not.toContain("disabled");
    expect(locked).not.toContain('data-ui="select.clear"');
  });

  it("rests a floating label in the value's place while nothing is chosen", () => {
    const props = { label: "Plan", options: plans, labelPlacement: "floating" as const };
    const empty = render(Field, { props }).body;
    expect(tag(empty, 'data-ui="select"')).not.toContain("data-floated");
    expect(empty).not.toContain("Select…");
    const filled = render(Field, { props: { ...props, value: 1 } }).body;
    expect(tag(filled, 'data-ui="select"')).toContain("data-floated");
  });
});

describe("a multi-select on the server", () => {
  const five = ["Apple", "Apricot", "Banana", "Blueberry", "Cherry"];

  it("renders every tag, for the box to clip, and all that is chosen for whoever cannot see", () => {
    const props = { label: "Fruit", id: "fruit", name: "fruit", options: five, value: five };
    const { body } = render(Multi, { props });
    expect(tags(body, 'data-ui="tag"')).toHaveLength(5);
    // How many fit is not known here: none is hidden, and nothing is counted.
    expect(body).not.toContain('data-hidden=""');
    expect(body).not.toContain('data-ui="multi-select.overflow"');
    const trigger = tag(body, 'data-ui="multi-select.trigger"');
    expect(attribute(trigger, "id")).toBe("fruit");
    expect(attribute(trigger, "role")).toBe("combobox");
    expect(trigger).toContain('data-filled=""');
    expect(body).toContain(">Apple, Apricot, Banana, Blueberry, Cherry</span>");
    expect(sent(body)).toEqual(five.map((value) => ["fruit", value]));
  });

  it("renders the placeholder and submits nothing while nothing is chosen", () => {
    const { body } = render(Multi, { props: { label: "Fruit", name: "fruit", options: five } });
    expect(body).toContain('data-ui="multi-select.placeholder"');
    expect(body).toContain("Select\u2026");
    expect(body).not.toContain('data-ui="multi-select.tags"');
    expect(body).not.toContain('data-ui="multi-select.clear"');
    expect(sent(body)).toEqual([]);
  });

  it("renders no list, and its tags with no way to remove them where they cannot be", () => {
    const props = { label: "Fruit", options: five, value: ["Apple"], open: true, readonly: true };
    const { body } = render(Multi, { props });
    expect(body).not.toContain('role="listbox"');
    expect(body).not.toContain("popover=");
    expect(body).not.toContain('data-ui="tag.remove"');
    expect(tag(body, 'data-ui="multi-select"')).toContain('data-readonly=""');
  });

  it("keeps the remove buttons of its tags out of the tab order", () => {
    const { body } = render(Multi, { props: { label: "Fruit", options: five, value: ["Apple"] } });
    expect(attribute(tag(body, 'data-ui="tag.remove"'), "tabindex")).toBe("-1");
  });
});

describe("a combobox on the server", () => {
  it("renders a text field with the label of its value, wired and closed", () => {
    const props = { label: "Plan", id: "plan", name: "plan", options: plans, value: 2 };
    const { body } = render(Combo, { props });
    const input = tag(body, 'data-ui="combobox.input"');
    expect(attribute(input, "id")).toBe("plan");
    expect(attribute(input, "value")).toBe("Team");
    expect(attribute(input, "type")).toBe("text");
    expect(attribute(input, "name")).toBeUndefined();
    expect(attribute(input, "role")).toBe("combobox");
    expect(attribute(input, "aria-haspopup")).toBe("listbox");
    expect(attribute(input, "aria-expanded")).toBe("false");
    expect(attribute(input, "aria-controls")).toBeUndefined();
    expect(attribute(input, "autocomplete")).toBe("off");
    expect(attribute(input, "inputmode")).toBeUndefined();
    expect(attribute(tag(body, 'data-ui="field.label"'), "for")).toBe("plan");
    expect(tag(body, 'data-ui="combobox"')).toContain('data-filled=""');
    expect(sent(body)).toEqual([["plan", "2"]]);
  });

  it("renders no list, whatever it is told about being open, and buttons that are no tab stops", () => {
    const props = { label: "Plan", options: plans, value: 1, open: true, keepMounted: true };
    const { body } = render(Combo, { props });
    expect(body).not.toContain('role="listbox"');
    expect(body).not.toContain("popover=");
    expect(attribute(tag(body, 'data-ui="combobox.chevron"'), "tabindex")).toBe("-1");
    expect(attribute(tag(body, 'data-ui="combobox.chevron"'), "aria-label")).toBe(
      "Show suggestions",
    );
    expect(attribute(tag(body, 'data-ui="combobox.clear"'), "tabindex")).toBe("-1");
  });

  it.for([
    [false, ""],
    [true, "Paris"],
  ] as const)(
    "keeps a value with no option, with freeText %s shown as '%s'",
    ([freeText, text]) => {
      const props = { label: "City", name: "city", options: ["Oslo"], value: "Paris", freeText };
      const { body } = render(Combo, { props });
      expect(attribute(tag(body, 'data-ui="combobox.input"'), "value") ?? "").toBe(text);
      expect(sent(body)).toEqual([["city", "Paris"]]);
    },
  );
});
