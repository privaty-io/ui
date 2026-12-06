import { render } from "svelte/server";
import { describe, expect, it } from "vitest";
import { controls } from "./testing/form-controls.fixture.js";
import { attributes } from "./testing/html.fixture.js";

// A field that is busy (`readonly="busy"`: its form is being sent, or is not live yet) takes
// no edits and looks as it did. A server's markup of it is that of the plain control, with
// what says "read-only" to the browser and to a reader added, and nothing else.

// Each with a value, and with the buttons it has for editing asked for: they are what a
// read-only control leaves out.
const filled: Record<string, Record<string, unknown>> = {
  "text-input": { value: "Ada", clearable: true },
  textarea: { value: "Ada" },
  "password-input": { value: "secret" },
  "search-input": { value: "Ada" },
  "number-input": { value: 3 },
  checkbox: { checked: true },
  switch: { checked: true },
  "checkbox-group": { value: ["One"] },
  "radio-group": { value: "One" },
  "segmented-control": { value: "One" },
  select: { value: "One", clearable: true },
  "multi-select": { value: ["One"] },
  combobox: { value: "One", clearable: true },
  "tags-input": { value: ["one", "two"] },
  calendar: { value: "2026-05-12" },
  "date-input": { value: "2026-05-12", clearable: true },
  "time-input": { value: "10:30", clearable: true },
  "date-picker": { value: "2026-05-12", clearable: true },
  "date-range-picker": { value: { start: "2026-05-12", end: "2026-05-14" }, clearable: true },
  "month-picker": { value: "2026-05", clearable: true },
  "week-picker": { value: "2026-W20", clearable: true },
  "time-picker": { value: "10:30", clearable: true },
};

// What a busy control says that a plain one does not, and what it says no longer: the keys
// that would edit it, and the keyboard a phone would show for it.
const said = / (?:readonly|aria-readonly|aria-keyshortcuts|inputmode)="[^"]*"/gu;

function plain(body: string): string {
  return body.replaceAll(said, "").replaceAll(/<!--.*?-->/gu, "");
}

const cases = controls.map(
  ([name, control, extra]) =>
    [name, control, { label: "Name", required: true, ...extra, ...filled[name] }] as const,
);

describe("a form control that is busy", () => {
  it.for(cases)("%s looks as it did", ([, control, given]) => {
    const free = render(control, { props: given }).body;
    const busy = render(control, { props: { ...given, readonly: "busy" } }).body;
    expect(plain(busy)).toBe(plain(free));
    expect(attributes(busy)).not.toContain("data-readonly");
  });

  it.for(cases)("%s says that it takes no edits", ([, control, given]) => {
    const busy = attributes(render(control, { props: { ...given, readonly: "busy" } }).body);
    expect(/ (?:readonly=""|aria-readonly="true")/u.test(busy)).toBe(true);
  });

  it.for(cases)("%s that is read-only by design is drawn so", ([, control, given]) => {
    const fixed = attributes(render(control, { props: { ...given, readonly: true } }).body);
    expect(fixed).toContain('data-readonly=""');
    expect(fixed).not.toContain('data-ui="field.marker"');
  });
});
