import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";
import {
  announced,
  announcerReady,
  clearAnnouncements,
  part,
  pointerAway,
  stage,
  text,
} from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import { inputOf, textInputs } from "../text-input/text-input.fixture.js";
import TextInput from "../text-input/text-input.svelte";

// What every form control gets from the field engine, seen through the first control built on it.

function markerOf(root: HTMLElement): HTMLElement | null {
  return root.querySelector<HTMLElement>('[data-ui="field.marker"]');
}

beforeAll(announcerReady);

afterEach(async () => {
  vi.restoreAllMocks();
  clearAnnouncements();
  await pointerAway();
});

describe("a field's description wiring", () => {
  it("lists the consumer's ids, the error, the description and the control's own, in that order", async () => {
    const [root] = await textInputs([
      { id: "f", "aria-describedby": "hint", error: "Wrong", description: "Help", counter: true },
    ]);
    expect(inputOf(root).getAttribute("aria-describedby")).toBe(
      "hint f-error f-description f-counter",
    );
  });

  it("follows the parts as they appear and disappear", async () => {
    const screen = await stage(TextInput, [{ label: "Name", id: "f" }]);
    const input = inputOf(screen.container);
    expect(input.hasAttribute("aria-describedby")).toBe(false);
    await screen.rerender({ instances: [{ label: "Name", id: "f", error: "Wrong" }] });
    expect(input.getAttribute("aria-describedby")).toBe("f-error");
    expect(input.getAttribute("aria-invalid")).toBe("true");
    await screen.rerender({ instances: [{ label: "Name", id: "f", description: "Help" }] });
    expect(input.getAttribute("aria-describedby")).toBe("f-description");
    expect(input.hasAttribute("aria-invalid")).toBe(false);
  });

  it("renders one message as text and several as a list", async () => {
    const [one, several] = await textInputs([{ error: "Wrong" }, { error: ["Short", "", "Odd"] }]);
    expect(part(one, "field.error").tagName).toBe("DIV");
    expect(part(one, "field.error").textContent.trim()).toBe("Wrong");
    const list = part(several, "field.error");
    expect(list.tagName).toBe("UL");
    expect([...list.children].map((item) => item.textContent)).toEqual(["Short", "Odd"]);
  });

  it("puts the error directly under the control, before the description", async () => {
    const [root] = await textInputs([{ error: "Wrong", description: "Help" }]);
    const error = part(root, "field.error").getBoundingClientRect();
    const control = part(root, "text-input.control").getBoundingClientRect();
    expect(error.top).toBeGreaterThanOrEqual(control.bottom);
    expect(part(root, "field.description").getBoundingClientRect().top).toBeGreaterThanOrEqual(
      error.bottom,
    );
  });
});

describe("a field's error announcement", () => {
  it("says the error with the field's name when it appears and when it changes", async () => {
    const screen = await stage(TextInput, [{ label: "Postal code" }]);
    const show = (error?: string): Promise<void> =>
      screen.rerender({ instances: [{ label: "Postal code", error }] });
    await show("Four digits");
    await expect.poll(() => announced()).toEqual(["Postal code: Four digits"]);
    await show("Four digits");
    await show("Not in Denmark");
    await expect.poll(() => announced()).toHaveLength(2);
    expect(announced()[1]).toBe("Postal code: Not in Denmark");
    await show();
    await show("Four digits");
    await expect.poll(() => announced()).toHaveLength(3);
  });

  it("does not announce an error that is there from the start", async () => {
    await textInputs([{ error: "Four digits" }]);
    expect(announced()).toEqual([]);
    expect(document.querySelector('[data-ui="field.error"]')?.hasAttribute("aria-live")).toBe(
      false,
    );
  });

  it("reads the name from a label that is a snippet, without the marker", async () => {
    const props = { label: text("Postal code"), required: true };
    const screen = await stage(TextInput, [props]);
    await screen.rerender({ instances: [{ ...props, error: ["Four digits", "Digits only"] }] });
    await expect.poll(() => announced()).toEqual(["Postal code: Four digits. Digits only"]);
  });
});

describe("a field's marker", () => {
  it("marks required fields by default, hidden from assistive technology", async () => {
    const [required, optional] = await textInputs([{ required: true }, {}]);
    expect(markerOf(required)?.textContent).toBe("*");
    expect(markerOf(required)?.getAttribute("aria-hidden")).toBe("true");
    expect(markerOf(required)?.parentElement).toBe(part(required, "field.label"));
    expect(markerOf(optional)).toBeNull();
  });

  it("marks the other fields under the optional policy, as part of the label", async () => {
    const [required, optional] = await textInputs([{ required: true }, {}], {
      config: { field: { marker: "optional" }, labels: { field: { optional: "(valgfri)" } } },
    });
    expect(markerOf(required)).toBeNull();
    expect(markerOf(optional)?.textContent).toBe("(valgfri)");
    expect(markerOf(optional)?.hasAttribute("aria-hidden")).toBe(false);
  });

  it("marks nothing under the none policy, and never a field that cannot be filled in", async () => {
    const none = await textInputs([{ required: true }, {}], {
      config: { field: { marker: "none" } },
    });
    expect(none.map((root) => markerOf(root))).toEqual([null, null]);
    const locked = await textInputs([
      { required: true, disabled: true },
      { required: true, readonly: true },
    ]);
    expect(locked.map((root) => markerOf(root))).toEqual([null, null]);
    expect(inputOf(locked[1]).getAttribute("aria-required")).toBe("true");
  });
});

describe("a field's label", () => {
  it("takes its placement from the instance, then the component's defaults, then config", async () => {
    const config = {
      field: { labelPlacement: "start" as const },
      defaults: { TextInput: { labelPlacement: "floating" as const } },
    };
    const [fromDefaults, own] = await textInputs([{}, { labelPlacement: "hidden" }], { config });
    expect(fromDefaults.dataset.labelPlacement).toBe("floating");
    expect(own.dataset.labelPlacement).toBe("hidden");
    const [fromConfig] = await textInputs([{}], { config: { field: config.field } });
    expect(fromConfig.dataset.labelPlacement).toBe("start");
  });

  it("takes its size the same way, and none when nothing sets one", async () => {
    const [plain] = await textInputs([{}]);
    expect(plain.dataset.size).toBeUndefined();
    const [fromDefaults, own] = await textInputs([{}, { size: "lg" }], {
      config: { defaults: { TextInput: { size: "sm" } } },
    });
    expect(fromDefaults.dataset.size).toBe("sm");
    expect(own.dataset.size).toBe("lg");
  });

  it("focuses the control when it is pressed", async () => {
    const [root] = await textInputs([{ labelPlacement: "top" }]);
    await userEvent.click(part(root, "field.label"));
    expect(document.activeElement).toBe(inputOf(root));
  });
});
