import { describe, expect, it } from "vitest";
import type { ColumnEntry } from "../column/entry.js";
import { planOf, writeAt } from "./plan.js";

// What an editor starts from: the paths of its fields and the values they hold.

interface Row {
  name: string;
  period: { start: string; end: string };
  months: Record<string, number>;
}

const row: Row = {
  name: "Anvil",
  period: { start: "2027-01-01", end: "2027-03-31" },
  months: { jan: 3, feb: 5 },
};

/** Stands for a column's editor: only whether it is there is asked. */
function drawn(): void {
  // Draws nothing.
}

type Given = Partial<ColumnEntry<Row>> & { field: string; from?: (row: Row) => unknown };

/** A column as the table holds it, with an editor unless it says otherwise. */
function column({ from, ...given }: Given): ColumnEntry<Row> {
  return {
    editor: drawn,
    createValue: undefined,
    editValue: from ?? ((held: Row) => Reflect.get(held, given.field) as unknown),
    ...given,
  } as unknown as ColumnEntry<Row>;
}

const month = (key: string): ColumnEntry<Row> =>
  column({
    field: key,
    createValue: 0,
    from: (held) => held.months[key],
    editorGroup: { field: "months", key },
  });

describe("the plan of an editor", () => {
  it("has a field for each column with an editor, under the column's own path or its `editField`", () => {
    const plan = planOf(
      [
        column({ field: "name" }),
        column({ field: "shown", editor: undefined }),
        column({ field: "city", editField: "address.city", from: () => "Oslo" }),
      ],
      { row },
    );
    expect([...plan.fields]).toEqual([
      ["name", { name: "name", endName: undefined }],
      ["city", { name: "address.city", endName: undefined }],
    ]);
    expect(plan.values).toEqual({ name: "Anvil", address: { city: "Oslo" } });
  });

  it("starts a new row from each column's `createValue`, and a row from what the column holds of it", () => {
    const columns = [column({ field: "name", createValue: "New" })];
    expect([planOf(columns).values, planOf(columns, { row }).values]).toEqual([
      { name: "New" },
      { name: "Anvil" },
    ]);
  });

  it("gives a range column two fields, and each the end of the range it holds", () => {
    const columns = [column({ field: "period", editField: "from", editEndField: "to" })];
    const plan = planOf(columns, { row });
    expect([plan.fields.get("period"), plan.values]).toEqual([
      { name: "from", endName: "to" },
      { from: "2027-01-01", to: "2027-03-31" },
    ]);
    // A new row whose column says nothing starts with neither end.
    expect(planOf(columns).values).toEqual({ from: undefined, to: undefined });
  });
});

describe("the columns of a group", () => {
  it("are entries of one list, numbered from 0 in their order, each with its key", () => {
    const plan = planOf([month("jan"), column({ field: "name" }), month("feb")], { row });
    expect(plan.values).toEqual({
      name: "Anvil",
      months: [
        { key: "jan", value: 3 },
        { key: "feb", value: 5 },
      ],
    });
    expect(plan.keys).toEqual([
      { name: "months.0.key", value: "jan" },
      { name: "months.1.key", value: "feb" },
    ]);
    expect(plan.fields.get("feb")).toEqual({ name: "months.1.value", endName: undefined });
  });

  it("name the key and the value of an entry as the group says", () => {
    const group = { field: "lines", key: 7, keyName: "sku", valueName: "amount" };
    const plan = planOf([column({ field: "a", createValue: 2, editorGroup: group })]);
    expect(plan.values).toEqual({ lines: [{ sku: 7, amount: 2 }] });
  });
});

describe("writing at a path", () => {
  it("makes a list where the next step is a number, and an object where it is a name", () => {
    const root = {};
    writeAt(root, "a.0.b", 1);
    writeAt(root, "a.1.b", 2);
    writeAt(root, "c.d", 3);
    expect(root).toEqual({ a: [{ b: 1 }, { b: 2 }], c: { d: 3 } });
    expect(Array.isArray(Reflect.get(root, "a"))).toBe(true);
  });

  it.for(["__proto__.polluted", "a.constructor.prototype.polluted", "prototype.x"])(
    "writes nothing through %s",
    (path) => {
      const root = {};
      writeAt(root, path, true);
      expect([root, Reflect.get({}, "polluted")]).toEqual([{}, undefined]);
    },
  );
});
