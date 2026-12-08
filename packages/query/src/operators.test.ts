import { describe, expect, it } from "vitest";
import { field } from "./fields.js";
import * as operators from "./operators.js";

// The operator table of the wire format, as the document has it: wire name, shape, and the
// kinds that may grant it.
const table = `
  eq value all
  ne value all
  gt value string,number,date
  gte value string,number,date
  lt value string,number,date
  lte value string,number,date
  in list all
  notIn list all
  contains text string
  startsWith text string
  endsWith text string
  like text string
  ilike text string
  isNull flag all
  isNotNull flag all`;

const kinds = ["string", "number", "boolean", "date"] as const;
const rows = table
  .trim()
  .split("\n")
  .map((line) => line.trim().split(" "))
  .map(([name = "", shape = "", granted = ""]) => ({
    name,
    shape,
    kinds: granted === "all" ? [...kinds] : granted.split(","),
  }));

const constants = [
  operators.eq,
  operators.ne,
  operators.gt,
  operators.gte,
  operators.lt,
  operators.lte,
  operators.isIn,
  operators.notIn,
  operators.contains,
  operators.startsWith,
  operators.endsWith,
  operators.like,
  operators.ilike,
  operators.isNull,
  operators.isNotNull,
];

describe("the operator table of the wire format", () => {
  it("is what the constants are, in its order, with its shapes", () => {
    expect(constants.map(({ name, shape }) => `${name} ${shape}`)).toEqual(
      rows.map(({ name, shape }) => `${name} ${shape}`),
    );
    expect(operators.operatorNames).toEqual(rows.map(({ name }) => name));
    expect(constants.filter((operator) => !Object.isFrozen(operator))).toEqual([]);
  });

  it.for(
    rows.flatMap((row) => kinds.map((kind) => [row.name, kind, row.kinds.includes(kind)] as const)),
  )("%s on a %s field is granted: %s", ([name, kind, granted]) => {
    const operator = constants.find((entry) => entry.name === name);
    const make = (): unknown => field({ kind, operators: [operator] } as never);
    if (granted) expect(make).not.toThrow();
    else expect(make).toThrow(new RegExp(`a ${kind} field cannot grant "${name}"`, "u"));
  });

  it("grants nothing by default that its kind may not", () => {
    const refused = kinds.flatMap((kind) =>
      field({ kind }).operators.filter(
        ({ name }) => rows.find((row) => row.name === name)?.kinds.includes(kind) !== true,
      ),
    );
    expect(refused).toEqual([]);
  });
});
