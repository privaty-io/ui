import { afterEach, describe, expect, it, vi } from "vitest";
import { normalizeOptions, toOptions } from "./options.js";

interface Supplier {
  id: number;
  name: string;
  country?: string;
  note?: string;
  closed?: boolean;
}

const suppliers: Supplier[] = [
  { id: 1, name: "Oak & Sons", country: "Denmark", note: "Timber" },
  { id: 2, name: "Nordic Steel", country: "Sweden", closed: true },
  { id: 3, name: "Fjord Glass", country: "Denmark" },
  { id: 4, name: "Unplaced" },
];

function unloaded(): Supplier[] | null | undefined {
  return null;
}

function silence(): void {
  // Keeps an expected warning out of the test output.
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("toOptions", () => {
  it("reads each field by property name, and keeps the record", () => {
    const options = toOptions(suppliers, {
      value: "id",
      label: "name",
      description: "note",
      disabled: "closed",
    });
    expect(options).toHaveLength(4);
    expect(options[0]).toMatchObject({ value: 1, label: "Oak & Sons", description: "Timber" });
    expect(options[0]?.item).toBe(suppliers[0]);
    expect(options[1]?.disabled).toBe(true);
    expect(options[2]?.disabled).toBeUndefined();
    expect(options[2]?.description).toBeUndefined();
    // Typed from the records: a numeric id gives numeric values.
    const first: number | undefined = options[0]?.value;
    expect(first).toBe(1);
  });

  it("reads each field through a function", () => {
    const options = toOptions(suppliers, {
      value: (supplier) => `s-${supplier.id}`,
      label: (supplier) => supplier.name.toUpperCase(),
      description: (supplier) => supplier.country,
      disabled: (supplier) => supplier.closed === true,
      keywords: (supplier) => [supplier.country ?? ""],
    });
    expect(options[1]).toMatchObject({
      value: "s-2",
      label: "NORDIC STEEL",
      description: "Sweden",
      disabled: true,
      keywords: ["Sweden"],
    });
    const first: string | undefined = options[0]?.value;
    expect(first).toBe("s-1");
  });
});

describe("normalizeOptions", () => {
  it("takes bare values, options and groups, and numbers the items across them", () => {
    const { items, sections } = normalizeOptions(
      [
        "a",
        { value: "b", label: "Bee" },
        { label: "More", options: ["c", { value: "d", label: "Dee" }] },
        "e",
      ],
      "Test",
    );
    expect(items.map((item) => [item.key, item.index, item.text])).toEqual([
      ["a", 0, "a"],
      ["b", 1, "Bee"],
      ["c", 2, "c"],
      ["d", 3, "Dee"],
      ["e", 4, "e"],
    ]);
    expect(sections.map((section) => [section.label, section.index, section.items.length])).toEqual(
      [
        [undefined, 0, 2],
        ["More", 1, 2],
        [undefined, 2, 1],
      ],
    );
    expect(items[0]?.option).toEqual({ value: "a", label: "a" });
  });

  it("hands an option back as it was given, with what it carries", () => {
    const plan = { value: 7, label: "Team", price: 12, disabled: true };
    const { items } = normalizeOptions([plan], "Test");
    expect(items[0]?.option).toBe(plan);
    expect(items[0]?.disabled).toBe(true);
    expect(items[0]?.option.price).toBe(12);
  });
});

describe("toOptions and groups", () => {
  it("gathers records under their group, in the order the groups first appear", () => {
    const options = toOptions(suppliers, { value: "id", label: "name", group: "country" });
    expect(options.map((entry) => ("options" in entry ? entry.label : entry.value))).toEqual([
      "Denmark",
      "Sweden",
      4,
    ]);
    const [denmark] = options;
    expect("options" in denmark ? denmark.options.map((o) => o.value) : []).toEqual([1, 3]);
  });

  it("gives no options for a list that has not loaded", () => {
    expect(toOptions(unloaded(), { value: "id", label: "name" })).toEqual([]);
    expect(toOptions(unloaded(), { value: "id", label: "name", group: "country" })).toEqual([]);
  });
});

describe("normalizeOptions and what it leaves out", () => {
  it("keeps the first of two options with one value, and says so", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(silence);
    const { items } = normalizeOptions(
      [{ value: "a", label: "First" }, { value: "a", label: "Second" }, "a"],
      "RadioGroup",
    );
    expect(items.map((item) => item.text)).toEqual(["First"]);
    expect(warn).toHaveBeenCalledTimes(2);
    expect(warn.mock.calls[0]?.[0]).toContain('RadioGroup: more than one option has the value "a"');
  });

  it("leaves out a group that holds nothing, and keeps two groups of one name apart", () => {
    const { sections } = normalizeOptions(
      [
        { label: "Empty", options: [] },
        { label: "Twice", options: ["a"] },
        { label: "Twice", options: ["b"] },
        { label: "Only repeats", options: ["a"] },
      ],
      "Test",
    );
    expect(
      sections.map((section) => [section.label, section.items.map((item) => item.key)]),
    ).toEqual([
      ["Twice", ["a"]],
      ["Twice", ["b"]],
    ]);
  });
});
