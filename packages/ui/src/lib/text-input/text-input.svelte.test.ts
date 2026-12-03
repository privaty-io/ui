import User from "@lucide/svelte/icons/user";
import { afterEach, describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { part, pointerAway, silence, text } from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import { inputOf, textInputs } from "./text-input.fixture.js";

afterEach(async () => {
  vi.restoreAllMocks();
  await pointerAway();
});

describe("TextInput", () => {
  it("renders the parts of a field in order, with the id on the input", async () => {
    const [root] = await textInputs([{ description: "As on your card", error: "Too short" }]);
    const input = inputOf(root);
    const label = part(root, "field.label");
    expect(root.tagName).toBe("DIV");
    expect(root.dataset.field).toBeDefined();
    expect(root.dataset.labelPlacement).toBe("top");
    expect([...root.children].map((child) => (child as HTMLElement).dataset.ui)).toEqual([
      "field.label",
      "text-input.control",
      "field.error",
      "field.description",
    ]);
    expect(label.tagName).toBe("LABEL");
    expect(label.getAttribute("for")).toBe(input.id);
    expect(label.id).toBe(`${input.id}-label`);
    expect(input.closest('[data-ui="text-input.control"]')).not.toBeNull();
    expect(input.type).toBe("text");
    expect(input.hasAttribute("aria-labelledby")).toBe(false);
  });

  it("puts the consumer's id on the input and derives the others from it", async () => {
    const [root] = await textInputs([{ id: "email", description: "Work", error: "Wrong" }]);
    expect(inputOf(root).id).toBe("email");
    expect(part(root, "field.label").id).toBe("email-label");
    expect(part(root, "field.error").id).toBe("email-error");
    expect(part(root, "field.description").id).toBe("email-description");
  });

  it("gives the root its class and the input every attribute it does not know", async () => {
    const onfocus = vi.fn<() => void>();
    const [root] = await textInputs([
      { class: "w-40", autocomplete: "name", name: "who", "data-testid": "x", onfocus },
    ]);
    const input = inputOf(root);
    expect(root.classList.contains("w-40")).toBe(true);
    expect(input.classList.contains("w-40")).toBe(false);
    expect(input.getAttribute("autocomplete")).toBe("name");
    expect(input.name).toBe("who");
    expect(input.dataset.testid).toBe("x");
    input.focus();
    expect(onfocus).toHaveBeenCalledOnce();
  });
});

describe("TextInput name", () => {
  it("is named by aria-label in place of a label", async () => {
    const [root] = await textInputs([{ label: undefined, "aria-label": "Search suppliers" }]);
    expect(root.querySelector("label")).toBeNull();
    expect(inputOf(root).getAttribute("aria-label")).toBe("Search suppliers");
  });

  it("warns when nothing names it", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(silence);
    await textInputs([{ label: undefined, placeholder: "Not a name" }]);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("TextInput: no name"));
  });
});

describe("TextInput states", () => {
  it("says required, invalid and read-only on the input and the root", async () => {
    const [root] = await textInputs([{ required: true, readonly: true, error: "Wrong" }]);
    const input = inputOf(root);
    expect(input.getAttribute("aria-required")).toBe("true");
    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(input.readOnly).toBe(true);
    expect(root.dataset.required).toBe("");
    expect(root.dataset.invalid).toBe("");
    expect(root.dataset.readonly).toBe("");
    expect(root.dataset.disabled).toBeUndefined();
  });

  it("is natively disabled, and says nothing it is not", async () => {
    const [off, plain] = await textInputs([{ disabled: true }, {}]);
    expect(inputOf(off).disabled).toBe(true);
    expect(off.dataset.disabled).toBe("");
    const input = inputOf(plain);
    for (const name of ["aria-required", "aria-invalid", "aria-describedby", "readonly"]) {
      expect(input.hasAttribute(name)).toBe(false);
    }
    expect(plain.dataset.filled).toBeUndefined();
  });

  it("never renders an attribute the browser validates by", async () => {
    const [root] = await textInputs([
      { required: true, maxlength: 5, value: "abc", type: "email" },
    ]);
    const input = inputOf(root);
    expect(input.required).toBe(false);
    expect(input.maxLength).toBe(5);
    await userEvent.type(input, "defgh");
    expect(input.value).toBe("abcde");
    expect(input.validity.valid).toBe(true);
    expect(input.willValidate).toBe(true);
  });
});

describe("TextInput invalid", () => {
  it("is invalid without an error only when told, and warns unless the reason is linked", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(silence);
    const [linked] = await textInputs([{ invalid: true, "aria-describedby": "elsewhere" }]);
    expect(inputOf(linked).getAttribute("aria-invalid")).toBe("true");
    expect(linked.querySelector('[data-ui="field.error"]')).toBeNull();
    expect(warn).not.toHaveBeenCalled();
    await textInputs([{ invalid: true }]);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("invalid without a reason"));
  });

  it("is not invalid for an empty error", async () => {
    const [none, empty] = await textInputs([{ error: "" }, { error: [] }]);
    expect(none.dataset.invalid).toBeUndefined();
    expect(empty.querySelector('[data-ui="field.error"]')).toBeNull();
  });
});

function hints(root: HTMLElement): (string | null)[] {
  return ["type", "inputmode", "autocapitalize", "spellcheck"].map((name) =>
    inputOf(root).getAttribute(name),
  );
}

describe("TextInput types of text", () => {
  it("renders hints for the keyboard, and never a type the browser validates", async () => {
    const [plain, email, url, tel] = await textInputs([
      { type: "text" },
      { type: "email" },
      { type: "url" },
      { type: "tel" },
    ]);
    expect(hints(plain)).toEqual(["text", null, null, null]);
    expect(hints(email)).toEqual(["text", "email", "none", "false"]);
    expect(hints(url)).toEqual(["text", "url", "none", "false"]);
    expect(hints(tel)).toEqual(["tel", "tel", null, "false"]);
    expect(inputOf(email).hasAttribute("autocomplete")).toBe(false);
  });

  it("lets the consumer's hints win", async () => {
    const [root] = await textInputs([
      { type: "email", inputmode: "text", autocapitalize: "words", spellcheck: true },
    ]);
    const input = inputOf(root);
    expect(input.getAttribute("inputmode")).toBe("text");
    expect(input.getAttribute("autocapitalize")).toBe("words");
    expect(input.getAttribute("spellcheck")).toBe("true");
    expect(input.type).toBe("text");
  });
});

describe("TextInput leading and trailing content", () => {
  it("renders the icon at the start of the box, hidden from assistive technology", async () => {
    const [root] = await textInputs([{ icon: User }]);
    const leading = part(root, "text-input.leading");
    expect(root.dataset.icon).toBe("");
    expect(leading.dataset.icon).toBe("");
    expect(leading.querySelector("svg")?.getAttribute("aria-hidden")).toBe("true");
    expect(leading.nextElementSibling).toBe(inputOf(root));
  });

  it("renders a leading snippet in place of the icon, and trailing after the input", async () => {
    const [root] = await textInputs([
      { icon: User, leading: text("https://"), trailing: text(".dk"), clearable: true, value: "x" },
    ]);
    const control = part(root, "text-input.control");
    expect(root.dataset.icon).toBeUndefined();
    expect(part(root, "text-input.leading").textContent.trim()).toBe("https://");
    expect(root.querySelector("svg")?.closest('[data-ui="text-input.clear"]')).not.toBeNull();
    expect([...control.children].map((child) => (child as HTMLElement).dataset.ui)).toEqual([
      "text-input.leading",
      "text-input.input",
      "text-input.trailing",
      "text-input.clear",
    ]);
  });

  it("focuses the input when content that is not interactive is pressed", async () => {
    const [root] = await textInputs([{ leading: text("https://"), trailing: text(".dk") }]);
    await userEvent.click(part(root, "text-input.leading"));
    expect(document.activeElement).toBe(inputOf(root));
    inputOf(root).blur();
    await userEvent.click(part(root, "text-input.trailing"));
    expect(document.activeElement).toBe(inputOf(root));
  });

  it("keeps a focused input focused when the box is pressed", async () => {
    const onblur = vi.fn<() => void>();
    const [root] = await textInputs([{ trailing: text(".dk"), onblur }]);
    inputOf(root).focus();
    await userEvent.click(part(root, "text-input.trailing"));
    expect(document.activeElement).toBe(inputOf(root));
    expect(onblur).not.toHaveBeenCalled();
  });
});
