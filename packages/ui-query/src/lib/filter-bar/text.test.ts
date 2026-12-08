import type { Condition } from "@privaty/query";
import { describe, expect, it } from "vitest";
import { filterBarLabels } from "../config.js";
import { productQuery } from "../state/products.fixture.js";
import { conditionText, valueText, type Wording } from "./text.js";

// What a chip says. The expectations are worked out by hand from the labels.

const wording: Wording = { metadata: productQuery, labels: filterBarLabels, locale: "en-GB" };
const says = (condition: Condition, given: Partial<Wording> = {}): string =>
  conditionText({ ...wording, ...given }, condition);

describe("the text of a chip", () => {
  it("is the field, the operator in words and the value", () => {
    expect([
      says({ field: "name", operator: "contains", value: "bri" }),
      says({ field: "price", operator: "gte", value: 1200.5 }),
      says({ field: "organic", operator: "eq", value: true }),
      says({ field: "organic", operator: "ne", value: false }),
    ]).toEqual([
      "name contains bri",
      "price is at least 1,200.5",
      "organic is Yes",
      "organic is not No",
    ]);
  });

  it("has no value for a flag, and the values of a list with commas between them", () => {
    expect([
      says({ field: "price", operator: "isNull", value: true }),
      says({ field: "category", operator: "in", value: ["cheese", "wine"] }),
    ]).toEqual(["price is empty", "category is one of cheese, wine"]);
  });

  it("words the operators of a date field by the date, and writes the date as the locale does", () => {
    expect([
      says({ field: "addedOn", operator: "gt", value: "2026-03-01" }),
      says({ field: "addedOn", operator: "eq", value: "2026-03-01" }, { locale: "da" }),
      says({ field: "price", operator: "gt", value: 3 }),
    ]).toEqual(["addedOn is after 01/03/2026", "addedOn is on 1.3.2026", "price is more than 3"]);
  });
});

describe("the text of a chip, as a page words it", () => {
  it("names a field by its label, and a value by the page's own text where it gives one", () => {
    const given: Partial<Wording> = {
      fieldLabels: { price: "Price" },
      formatValue: (field, value) => (field === "price" ? `${String(value)} kr.` : undefined),
    };
    expect([
      says({ field: "price", operator: "lt", value: 10 }, given),
      says({ field: "name", operator: "eq", value: "Brie" }, given),
      valueText({ ...wording, ...given }, "organic", true),
    ]).toEqual(["Price is less than 10 kr.", "name is Brie", "Yes"]);
  });

  it("takes its words from the labels it is handed", () => {
    const labels = {
      ...filterBarLabels,
      true: "Ja",
      operators: { ...filterBarLabels.operators, eq: "er" },
    };
    expect(says({ field: "organic", operator: "eq", value: true }, { labels })).toBe(
      "organic er Ja",
    );
  });
});
