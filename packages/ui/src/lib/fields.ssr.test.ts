import { render } from "svelte/server";
import { describe, expect, it } from "vitest";
import RequiredMarker from "./field/required-marker.svelte";
import { controls, type Loose } from "./testing/form-controls.fixture.js";
import { attribute, attributes, tag } from "./testing/html.fixture.js";
import TextInput from "./text-input/text-input.svelte";

// Every form control is drawn in the one frame of the field engine. What a server writes
// around the control is the same whichever control it is: the label with its marker, the
// error and the description, each wired to the control by its id.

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

const required = render(TextInput as unknown as Loose, { props: said }).body;
const model = frame(required);

/** The marker in some markup, as it was written: its classes are what is compared. */
function markerOf(html: string): string {
  return /<span data-ui="field\.marker"[^>]*>[^<]*<\/span>/u.exec(html)?.[0] ?? "no marker";
}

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

describe("what says that something is required and is no field", () => {
  it("has the marker a field has, and the word for it after it", () => {
    const { body } = render(RequiredMarker as unknown as Loose);
    expect(markerOf(body)).toBe(markerOf(required));
    expect(markerOf(body)).toContain('aria-hidden="true"');
    expect(attributes(body)).toMatch(/<span data-ui="field\.required-text"> required<\/span>/u);
  });
});
