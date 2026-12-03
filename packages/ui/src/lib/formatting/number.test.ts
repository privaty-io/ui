import { describe, expect, it } from "vitest";
import { written } from "./number.fixture.js";
import { formatNumber, numberSymbols, parseNumber, plainNumber } from "./number.js";

const locales = ["da", "en-US", "de", "fr", "en-IN"];
const formats: Intl.NumberFormatOptions[] = [
  {},
  { minimumFractionDigits: 2, maximumFractionDigits: 2 },
  { style: "percent", maximumFractionDigits: 1 },
  { style: "currency", currency: "DKK" },
  { style: "currency", currency: "EUR", currencyDisplay: "code" },
  { style: "currency", currency: "USD", currencyDisplay: "name" },
  { style: "currency", currency: "USD", currencySign: "accounting" },
];
const values = [0, 1, -1, 0.5, 12, 999, 1000, -1234.5, 1234567.89, 0.07, 12345678.9];

describe("formatNumber", () => {
  it.for(written)("writes %s with %o as the locale does", ([value, options, text]) => {
    expect(formatNumber(value, options)).toBe(text);
  });

  it("shows the same fraction digits on every value when the format fixes them", () => {
    const options = { locale: "da", minimumFractionDigits: 2, maximumFractionDigits: 2 };
    expect([1, 1.5, 1.257].map((value) => formatNumber(value, options))).toEqual([
      "1,00",
      "1,50",
      "1,26",
    ]);
  });

  it("gives an empty string for what is not a number, and never throws", () => {
    expect([null, undefined, Number.NaN].map((value) => formatNumber(value))).toEqual(["", "", ""]);
  });
});

describe("parseNumber", () => {
  it.for(locales)("reads back what formatNumber wrote, in %s", (locale) => {
    for (const format of formats) {
      const options = { locale, ...format };
      for (const value of values) {
        const text = formatNumber(value, options);
        // To the precision the format displays: what it wrote is what is read.
        expect(formatNumber(parseNumber(text, options), options), text).toBe(text);
      }
    }
    expect(parseNumber(formatNumber(-1234.5, { locale }), { locale })).toBe(-1234.5);
    expect(parseNumber(formatNumber(0.125, { locale, style: "percent" }), { locale })).toBeNull();
  });

  it("ignores grouping, spaces and the symbols of the format", () => {
    expect(parseNumber("1.234.567,5", { locale: "da" })).toBe(1234567.5);
    expect(parseNumber(" 1 234 567,5 ", { locale: "fr" })).toBe(1234567.5);
    expect(parseNumber("1\u202F234\u00A0567,5", { locale: "fr" })).toBe(1234567.5);
    expect(parseNumber("1’234.5", { locale: "de-CH" })).toBe(1234.5);
    expect(parseNumber("1'234.5", { locale: "de-CH" })).toBe(1234.5);
    const kroner = { locale: "da", style: "currency", currency: "DKK" } as const;
    expect(parseNumber("1.250,00 kr.", kroner)).toBe(1250);
    expect(parseNumber("kr 1.250", kroner)).toBe(1250);
    expect(parseNumber("DKK 1250,5", kroner)).toBe(1250.5);
    expect(parseNumber("dkk1250,5", kroner)).toBe(1250.5);
    expect(parseNumber("$1,250.50", { locale: "en-US", style: "currency", currency: "USD" })).toBe(
      1250.5,
    );
  });
});

describe("parseNumber signs, percentages and digits", () => {
  it("takes the locale's minus sign and the ASCII hyphen, in front or behind", () => {
    expect(parseNumber("-12,5", { locale: "da" })).toBe(-12.5);
    expect(parseNumber("\u221212,5", { locale: "sv" })).toBe(-12.5);
    expect(parseNumber("-12,5", { locale: "sv" })).toBe(-12.5);
    expect(parseNumber("12,5-", { locale: "da" })).toBe(-12.5);
    expect(parseNumber("-0", { locale: "da" })).toBe(0);
    const accounting = {
      locale: "en-US",
      style: "currency",
      currency: "USD",
      currencySign: "accounting",
    } as const;
    expect(parseNumber("($1,250.50)", accounting)).toBe(-1250.5);
    expect(parseNumber("(12)", { locale: "en-US" })).toBeNull();
  });

  it("reads a percentage as the fraction it stands for", () => {
    const percent = { locale: "da", style: "percent" } as const;
    expect(parseNumber("12", percent)).toBe(0.12);
    expect(parseNumber("12 %", percent)).toBe(0.12);
    expect(parseNumber("33,3%", percent)).toBe(0.333);
    expect(parseNumber("0,5 %", percent)).toBe(0.005);
    expect(parseNumber("150", percent)).toBe(1.5);
  });

  it("reads the digits of the locale's numbering system", () => {
    const arabic = { locale: "ar-EG", numberingSystem: "arab" };
    expect(parseNumber(formatNumber(1234.5, arabic), arabic)).toBe(1234.5);
    expect(parseNumber("1234.5", arabic)).toBe(1234.5);
    expect(parseNumber("१२३", { locale: "hi-IN-u-nu-deva" })).toBe(123);
  });
});

describe("parseNumber and the other separator", () => {
  it("reads a single period as the decimal separator where a comma is, unless it can only be grouping", () => {
    const da = { locale: "da" };
    expect(parseNumber("1.5", da)).toBe(1.5);
    expect(parseNumber("1.50", da)).toBe(1.5);
    expect(parseNumber("1.5000", da)).toBe(1.5);
    expect(parseNumber("1.500", da)).toBe(1500);
    expect(parseNumber("12.500", da)).toBe(12500);
    expect(parseNumber("1.234.567", da)).toBe(1234567);
    expect(parseNumber("1.500,5", da)).toBe(1500.5);
    expect(parseNumber(".5", da)).toBe(0.5);
  });

  it("does not take three digits for grouping where grouping cannot be meant", () => {
    const da = { locale: "da" };
    expect(parseNumber("0.500", da)).toBe(0.5);
    expect(parseNumber(".500", da)).toBe(0.5);
    expect(parseNumber("1234.500", da)).toBe(1234.5);
  });

  it("mirrors the rule where the decimal separator is a period", () => {
    const en = { locale: "en-US" };
    expect(parseNumber("1,5", en)).toBe(1.5);
    expect(parseNumber("1,500", en)).toBe(1500);
    expect(parseNumber("1,234,567", en)).toBe(1234567);
    expect(parseNumber("1,500.5", en)).toBe(1500.5);
    expect(parseNumber("12,34", { locale: "en-IN" })).toBe(12.34);
    expect(parseNumber("1.5", { locale: "fr" })).toBe(1.5);
  });
});

describe("parseNumber and what is not a number", () => {
  it.for(["", " ", "-", "1,", ",", "1,,5", "1,5,5", "--1", "1-2", "abc", "12abc", "1e5", "kr."])(
    "gives null for %j, without throwing",
    (text) => {
      expect(parseNumber(text, { locale: "da", style: "currency", currency: "DKK" })).toBeNull();
    },
  );

  it("does not take the symbols of another format", () => {
    expect(parseNumber("12 %", { locale: "da" })).toBeNull();
    expect(parseNumber("$12", { locale: "da", style: "currency", currency: "DKK" })).toBeNull();
  });
});

describe("numberSymbols and plainNumber", () => {
  it("knows what a format is written with", () => {
    expect(numberSymbols({ locale: "da" })).toMatchObject({
      decimal: ",",
      group: ".",
      fraction: true,
      percent: false,
    });
    expect(numberSymbols({ locale: "fr" }).group).toBe("");
    expect(numberSymbols({ locale: "en-US", maximumFractionDigits: 0 }).fraction).toBe(false);
    expect(numberSymbols({ locale: "sv" }).minus).toContain("\u2212");
    expect(numberSymbols({ locale: "da", style: "currency", currency: "DKK" }).affixes).toEqual(
      expect.arrayContaining(["kr.", "kr", "dkk"]),
    );
  });

  it("writes a number as a form submits it", () => {
    expect([1234.5, -0.5, 0, -0, 1e21, 1e-7, 0.1 + 0.2].map((value) => plainNumber(value))).toEqual(
      ["1234.5", "-0.5", "0", "0", "1000000000000000000000", "0.0000001", "0.30000000000000004"],
    );
    expect([null, undefined, Number.NaN, Infinity].map((value) => plainNumber(value))).toEqual([
      "",
      "",
      "",
      "",
    ]);
  });
});
