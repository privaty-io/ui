import type { Component } from "svelte";
import { render } from "svelte/server";
import { describe, expect, it } from "vitest";
import Calendar from "./calendar/calendar.svelte";
import CheckboxGroup from "./checkbox-group/checkbox-group.svelte";
import Checkbox from "./checkbox/checkbox.svelte";
import Combobox from "./combobox/combobox.svelte";
import DateInput from "./date-input/date-input.svelte";
import DatePicker from "./date-picker/date-picker.svelte";
import DateRangePicker from "./date-range-picker/date-range-picker.svelte";
import MonthPicker from "./month-picker/month-picker.svelte";
import MultiSelect from "./multi-select/multi-select.svelte";
import NumberInput from "./number-input/number-input.svelte";
import PasswordInput from "./password-input/password-input.svelte";
import RadioGroup from "./radio-group/radio-group.svelte";
import SearchInput from "./search-input/search-input.svelte";
import SegmentedControl from "./segmented-control/segmented-control.svelte";
import Select from "./select/select.svelte";
import Switch from "./switch/switch.svelte";
import TagsInput from "./tags-input/tags-input.svelte";
import { attribute, attributes, tag } from "./testing/html.fixture.js";
import TextInput from "./text-input/text-input.svelte";
import Textarea from "./textarea/textarea.svelte";
import TimeInput from "./time-input/time-input.svelte";
import TimePicker from "./time-picker/time-picker.svelte";
import WeekPicker from "./week-picker/week-picker.svelte";

// Every form control is drawn in the one frame of the field engine. What a server writes
// around the control is the same whichever control it is: the label with its marker, the
// error and the description, each wired to the control by its id.

type Loose = Component<Record<string, unknown>>;
const options = ["One", "Two"];
const controls: [string, Loose, Record<string, unknown>][] = (
  [
    ["text-input", TextInput, {}],
    ["textarea", Textarea, {}],
    ["password-input", PasswordInput, {}],
    ["search-input", SearchInput, {}],
    ["number-input", NumberInput, {}],
    ["checkbox", Checkbox, {}],
    ["switch", Switch, {}],
    ["checkbox-group", CheckboxGroup, { options }],
    ["radio-group", RadioGroup, { options }],
    ["segmented-control", SegmentedControl, { options }],
    ["select", Select, { options }],
    ["multi-select", MultiSelect, { options }],
    ["combobox", Combobox, { options }],
    ["tags-input", TagsInput, {}],
    ["calendar", Calendar, { today: "2026-05-20" }],
    ["date-input", DateInput, {}],
    ["time-input", TimeInput, {}],
    ["date-picker", DatePicker, { today: "2026-05-20" }],
    ["date-range-picker", DateRangePicker, { today: "2026-05-20" }],
    ["month-picker", MonthPicker, { today: "2026-05-20" }],
    ["week-picker", WeekPicker, { today: "2026-05-20" }],
    ["time-picker", TimePicker, {}],
  ] as [string, unknown, Record<string, unknown>][]
).map(([name, component, extra]) => [name, component as Loose, extra]);

const said = {
  label: "Name",
  description: "As in your passport.",
  error: "Wrong.",
  required: true,
};

// A plain group has no state for "required", so a required field whose target is one says it
// in its name. That is the one difference between the frames, and these two have it.
const inWords = /<span data-ui="field\.required-text">[^<]*<\/span>/u;
const groups = new Set(["checkbox-group", "calendar"]);

/** The element that holds `marker`, with its content, its ids taken out. */
function element(html: string, marker: string): string {
  const plain = attributes(html);
  const start = plain.lastIndexOf("<", plain.indexOf(marker));
  if (start === -1) return "";
  const name = /^<(\w+)/u.exec(plain.slice(start))?.[1] ?? "";
  const end = plain.indexOf(`</${name}>`, start);
  return (
    plain
      .slice(start, end)
      .replaceAll(/ (?:id|for)="[^"]*"/gu, "")
      .replace(inWords, "")
      // The marks Svelte leaves for hydration say which branch was taken.
      .replaceAll(/<!--.*?-->/gu, "")
  );
}

function frame(body: string): Record<string, string> {
  return {
    label: element(body, 'data-ui="field.label"'),
    error: element(body, 'data-ui="field.error"'),
    description: element(body, 'data-ui="field.description"'),
  };
}

const model = frame(render(TextInput as unknown as Loose, { props: said }).body);

describe("every form control on the server", () => {
  it("has a model to be held to", () => {
    expect(model.label).toContain('data-ui="field.marker"');
    expect(model.label).toContain("Name");
    expect(model.error).toContain("Wrong.");
    expect(model.description).toContain("As in your passport.");
  });

  it.for(controls)(
    "%s is drawn in the field's frame, with the same markup",
    ([name, control, extra]) => {
      const { body } = render(control, { props: { ...said, ...extra } });
      const root = tag(body, `data-ui="${name}"`);
      expect([
        attribute(root, "data-invalid"),
        attribute(root, "data-required"),
        attribute(root, "data-label-placement") !== undefined,
      ]).toEqual(["", "", true]);
      expect(frame(body)).toEqual(model);
      expect(inWords.test(attributes(body))).toBe(groups.has(name));
      // The error and the description are wired to something by their ids.
      const plain = attributes(body);
      const ids = ["field.error", "field.description"].map((part) =>
        attribute(tag(body, `data-ui="${part}"`), "id"),
      );
      const described = [...plain.matchAll(/ aria-describedby="([^"]*)"/gu)].map(
        (match) => match[1],
      );
      expect(
        described.some((list) => ids.every((id) => id !== undefined && list?.includes(id))),
      ).toBe(true);
    },
  );
});
