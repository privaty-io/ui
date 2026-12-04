import { describe, expect, it } from "vitest";
import { labelPieces, matchesQuery, narrow } from "./filter.js";
import { normalizeOptions } from "./options.js";

const options = [
  "Stockholm",
  { label: "North America", options: ["New York", "Montréal"] },
  { label: "Asia", options: [{ value: "tyo", label: "Tokyo", keywords: ["Japan", "Edo"] }] },
  { value: "cph", label: "Copenhagen", keywords: ["København"] },
];
const collection = normalizeOptions(options, "Test");
const labels = (query: string, filter?: Parameters<typeof narrow>[2]): string[] =>
  narrow(collection, query, filter).items.map((item) => item.text);

describe("the built-in filter", () => {
  it.for([
    ["york", true],
    ["YORK new", true],
    ["  new   york ", true],
    ["new jersey", false],
    ["ew or", true],
    ["", true],
  ] as const)("New York, asked for '%s': %s", ([query, kept]) => {
    expect(matchesQuery({ value: 1, label: "New York" }, query)).toBe(kept);
  });

  it("ignores accents on either side, and looks in the keywords", () => {
    expect(matchesQuery({ value: 1, label: "Montréal" }, "montreal")).toBe(true);
    expect(matchesQuery({ value: 1, label: "Montreal" }, "montréal")).toBe(true);
    expect(matchesQuery({ value: 1, label: "Tokyo", keywords: ["Japan"] }, "jap")).toBe(true);
    expect(matchesQuery({ value: 1, label: "Tokyo", keywords: ["Japan"] }, "to ja")).toBe(true);
  });

  it("does not match a word across the label and a keyword", () => {
    expect(matchesQuery({ value: 1, label: "Tok", keywords: ["yo"] }, "tokyo")).toBe(false);
  });
});

describe("narrowing a collection", () => {
  it("keeps what matches, in the order it was in", () => {
    expect(labels("o")).toEqual(["Stockholm", "New York", "Montréal", "Tokyo", "Copenhagen"]);
    expect(labels("japan")).toEqual(["Tokyo"]);
    expect(labels("nothing like it")).toEqual([]);
  });

  it("counts the items anew, and leaves out a group with nothing left in it", () => {
    const narrowed = narrow(collection, "ne");
    expect(narrowed.items.map((item) => [item.text, item.index])).toEqual([["New York", 0]]);
    expect(narrowed.sections.map((section) => [section.label, section.index])).toEqual([
      ["North America", 0],
    ]);
    expect(narrowed.sections[0]?.items[0]).toBe(narrowed.items[0]);
  });

  it("keeps everything for an empty query, and when it is told not to filter", () => {
    expect(narrow(collection, "")).toBe(collection);
    expect(narrow(collection, "   ")).toBe(collection);
    expect(narrow(collection, "tokyo", false)).toBe(collection);
  });

  it("asks a filter of the consumer's own, with the option as it was given", () => {
    const seen: unknown[] = [];
    const kept = labels("k", (option, query) => {
      seen.push(option);
      return option.label.startsWith("T") && query === "k";
    });
    expect(kept).toEqual(["Tokyo"]);
    expect(seen).toContain(options[3]);
    expect(seen).toContainEqual({ value: "Stockholm", label: "Stockholm" });
  });
});

const marked = (label: string, query: string): string =>
  labelPieces(label, query)
    .map((piece) => (piece.match ? `[${piece.text}]` : piece.text))
    .join("");

describe("the parts of a label that a query matched", () => {
  it.for([
    ["New York", "york", "New [York]"],
    ["New York", "new york", "[New] [York]"],
    ["Montréal", "real", "Mont[réal]"],
    ["Banana", "an", "B[anan]a"],
    ["Banana", "ana nan", "B[anana]"],
    ["Tokyo", "japan", "Tokyo"],
    ["Tokyo", "", "Tokyo"],
    ["", "a", ""],
  ] as const)("%s for '%s' is %s", ([label, query, expected]) => {
    expect(marked(label, query)).toBe(expected);
  });

  it("gives the label back whole, piece by piece", () => {
    const pieces = labelPieces("Côte d’Ivoire", "cote ivo");
    expect(pieces.map((piece) => piece.text).join("")).toBe("Côte d’Ivoire");
    expect(pieces.filter((piece) => piece.match).map((piece) => piece.text)).toEqual([
      "Côte",
      "Ivo",
    ]);
  });
});
