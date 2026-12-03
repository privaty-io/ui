import { afterEach, describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { formatNumber } from "../formatting/number.js";
import { markup, part, px } from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import { textInputs } from "../text-input/text-input.fixture.js";
import { type Change, inputOf, numberInputs } from "./number-input.fixture.js";

const formats: Intl.NumberFormatOptions[] = [
  {},
  { style: "percent", maximumFractionDigits: 1 },
  { style: "currency", currency: "EUR" },
];

const cases = ["da", "en-US", "de", "fr", "en-IN"].flatMap((locale) =>
  formats.map((format): [string, Intl.NumberFormatOptions] => [locale, format]),
);

function partNames(root: HTMLElement): (string | undefined)[] {
  return [...part(root, "number-input.control").children].map(
    (child) => (child as HTMLElement).dataset.ui,
  );
}

// Nothing here moves the pointer, so there is none to put away.
afterEach(() => {
  vi.restoreAllMocks();
});

describe("NumberInput", () => {
  it("renders the field's parts around a text input that carries the id", async () => {
    const [root] = await numberInputs([
      { id: "amount", value: 12, error: "Wrong", description: "Help", required: true },
    ]);
    const input = inputOf(root);
    expect(input.id).toBe("amount");
    expect(input.type).toBe("text");
    expect(input.value).toBe("12");
    expect(part(root, "field.label").getAttribute("for")).toBe("amount");
    expect(input.getAttribute("aria-describedby")).toBe("amount-error amount-description");
    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(input.getAttribute("aria-required")).toBe("true");
    expect(partNames(root)).toEqual(["number-input.input", "number-input.steppers"]);
  });

  it("is a spinbutton that says its value, its limits and the text it shows", async () => {
    const percent = { style: "percent", maximumFractionDigits: 1 } as const;
    const [filled, empty] = await numberInputs([
      { value: 0.125, min: 0, max: 1, formatOptions: percent },
      {},
    ]);
    const input = inputOf(filled);
    expect(input.getAttribute("role")).toBe("spinbutton");
    expect(input.getAttribute("aria-valuenow")).toBe("0.125");
    expect(input.getAttribute("aria-valuemin")).toBe("0");
    expect(input.getAttribute("aria-valuemax")).toBe("1");
    expect(input.getAttribute("aria-valuetext")).toBe("12.5%");
    expect(input.getAttribute("aria-keyshortcuts")).toBe("ArrowUp ArrowDown");
    for (const name of ["aria-valuenow", "aria-valuemin", "aria-valuemax", "aria-valuetext"]) {
      expect(inputOf(empty).hasAttribute(name)).toBe(false);
    }
  });
});

describe("NumberInput and the browser", () => {
  it("has nothing the browser would validate, spin or submit by", async () => {
    const [root] = await numberInputs([
      { value: 250, min: 0, max: 100, step: 5, required: true, name: "amount" },
    ]);
    const input = inputOf(root);
    for (const name of ["min", "max", "step", "required", "name", "pattern"]) {
      expect(input.hasAttribute(name)).toBe(false);
    }
    expect(input.validity.valid).toBe(true);
    expect(input.value).toBe("250");
  });

  it("shows null and undefined as an empty field", async () => {
    const [none, missing, zero] = await numberInputs([
      { value: null },
      { value: undefined },
      { value: 0 },
    ]);
    expect([none, missing, zero].map((root) => inputOf(root).value)).toEqual(["", "", "0"]);
    expect(none.dataset.filled).toBeUndefined();
    expect(zero.dataset.filled).toBe("");
  });
});

describe("NumberInput in a locale", () => {
  it.for(cases)("shows and reads a number in %s with %o", async ([locale, formatOptions]) => {
    const onvaluechange = vi.fn<Change>();
    const [root] = await numberInputs([{ value: 1234.5, formatOptions, onvaluechange }], {
      config: { locale },
    });
    const format = { locale, ...formatOptions };
    expect(inputOf(root).value).toBe(formatNumber(1234.5, format));
    await userEvent.fill(inputOf(root), formatNumber(-9876.25, format));
    expect(onvaluechange).toHaveBeenLastCalledWith(-9876.25, { reason: "input" });
  });

  it("writes a number the way each locale does", async () => {
    const kroner = { style: "currency", currency: "DKK" } as const;
    const [plain, money] = await numberInputs(
      [{ value: 1234567.5 }, { value: 1250, formatOptions: kroner }],
      { config: { locale: "da" } },
    );
    const [indian] = await numberInputs([{ value: 1234567.5 }], { config: { locale: "en-IN" } });
    const [french] = await numberInputs([{ value: 1234567.5 }], { config: { locale: "fr" } });
    expect(inputOf(plain).value).toBe("1.234.567,5");
    expect(inputOf(money).value).toBe("1.250,00\u00A0kr.");
    expect(inputOf(indian).value).toBe("12,34,567.5");
    expect(inputOf(french).value).toBe("1\u202F234\u202F567,5");
  });
});

describe("NumberInput keyboard on a screen", () => {
  it("asks for the decimal keypad, or the numeric one when the format has no fraction", async () => {
    const [decimal, whole] = await numberInputs([
      {},
      { formatOptions: { maximumFractionDigits: 0 } },
    ]);
    expect(inputOf(decimal).inputMode).toBe("decimal");
    expect(inputOf(whole).inputMode).toBe("numeric");
  });

  it("asks for the full keyboard where the keypad has no minus key and one is needed", async () => {
    vi.spyOn(navigator, "userAgent", "get").mockReturnValue("Mozilla/5.0 (iPhone; CPU iPhone OS)");
    const [negative, positive] = await numberInputs([{}, { min: 0 }]);
    await expect.poll(() => inputOf(negative).inputMode).toBe("text");
    expect(inputOf(positive).inputMode).toBe("decimal");
  });
});

describe("NumberInput layout", () => {
  it.for([undefined, "sm", "md", "lg"] as const)(
    "is as tall as a text input at size %s, with steppers as tall as the box",
    async (size) => {
      const [plain, floating] = await numberInputs([
        { size, value: 1 },
        { size, value: 1, labelPlacement: "floating" },
      ]);
      const [text, textFloating] = await textInputs([
        { size },
        { size, labelPlacement: "floating" },
      ]);
      const pairs = [
        [plain, text],
        [floating, textFloating],
      ] as const;
      for (const [number, reference] of pairs) {
        const box = part(number, "number-input.control");
        expect(box.offsetHeight).toBe(part(reference, "text-input.control").offsetHeight);
        const border = px(getComputedStyle(box).borderTopWidth);
        const steppers = part(number, "number-input.steppers").getBoundingClientRect();
        expect(steppers.height).toBeCloseTo(box.offsetHeight - 2 * border, 0);
        expect(steppers.right).toBeCloseTo(box.getBoundingClientRect().right - border, 0);
      }
    },
  );

  it("shows digits of one width", async () => {
    const [root] = await numberInputs([{ value: 1 }]);
    expect(getComputedStyle(inputOf(root)).fontVariantNumeric).toContain("tabular-nums");
  });
});

describe("NumberInput label and content", () => {
  it("rests a floating label only while the field is empty and has nothing beside the number", async () => {
    const floating = { labelPlacement: "floating" } as const;
    const [empty, filled, unit] = await numberInputs([
      floating,
      { ...floating, value: 0 },
      { ...floating, trailing: markup("<span>kg</span>") },
    ]);
    expect(empty.dataset.floated).toBeUndefined();
    expect(inputOf(empty).dataset.fieldProbe).toBe("");
    expect(filled.dataset.floated).toBe("");
    expect(unit.dataset.floated).toBe("");
  });

  it("carries the classes for a coarse pointer and forced colors, which a test page cannot be given", async () => {
    const [root] = await numberInputs([{ value: 1 }]);
    const steppers = part(root, "number-input.steppers");
    expect(steppers.className).toContain("pointer-coarse:flex-row-reverse");
    expect(steppers.className).toContain("pointer-coarse:[&_[data-coarse]]:block");
    expect(part(root, "number-input.increment").className).toContain(
      "forced-colors:aria-disabled:text-[GrayText]",
    );
    const [chevron, plus] = [
      steppers.querySelector("[data-fine]"),
      steppers.querySelector("[data-coarse]"),
    ];
    expect(getComputedStyle(chevron as Element).display).not.toBe("none");
    expect(getComputedStyle(plus as Element).display).toBe("none");
  });

  it("puts trailing content before the steppers, and leading content or the icon first", async () => {
    const [root] = await numberInputs([
      { leading: markup("<span>±</span>"), trailing: markup("<span>kg</span>") },
    ]);
    expect(partNames(root)).toEqual([
      "number-input.leading",
      "number-input.input",
      "number-input.trailing",
      "number-input.steppers",
    ]);
  });
});
