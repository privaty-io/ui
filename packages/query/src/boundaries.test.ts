import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import * as array from "./array/index.js";
import * as entry from "./index.js";

const root = new URL("./", import.meta.url);
const files = readdirSync(root, { recursive: true, encoding: "utf8" }).filter((name) =>
  name.endsWith(".ts"),
);
const library = files.filter((name) => !/\.(test|fixture)\.ts$/u.test(name));

function importsOf(name: string): string[] {
  const text = readFileSync(new URL(name, root), "utf8");
  return [...text.matchAll(/from\s+"([^"]+)"/gu)].map((match) => match.at(1) ?? "");
}

// The engine is to leave for a project of its own, and runs wherever the language does.
describe("what the engine reaches", () => {
  it("imports valibot and its own files, and nothing else", () => {
    const foreign = library.flatMap((name) =>
      importsOf(name)
        .filter((from) => from !== "valibot" && !from.startsWith("."))
        .map((from) => `${name}: ${from}`),
    );
    expect(library.length).toBeGreaterThan(20);
    expect(foreign).toEqual([]);
  });

  it("writes every relative import with its extension", () => {
    const bare = library.flatMap((name) =>
      importsOf(name).filter((from) => from.startsWith(".") && !from.endsWith(".js")),
    );
    expect(bare).toEqual([]);
  });

  it("needs no valibot for what a user interface calls", () => {
    const helpers = ["conditions.ts", "fragments.ts", "parts.ts", "text.ts", "metadata.ts"];
    expect(helpers.flatMap((name) => importsOf(name).filter((from) => from === "valibot"))).toEqual(
      [],
    );
    expect(
      library.filter((name) => name.startsWith("array/")).flatMap((name) => importsOf(name)),
    ).not.toContain("valibot");
  });

  it("keeps the array converter out of the main entry", () => {
    expect(importsOf("index.ts").filter((from) => from.includes("array"))).toEqual([]);
  });
});

describe("the entries", () => {
  it("export what the catalogue lists", () => {
    const listed =
      "eq ne gt gte lt lte isIn notIn contains startsWith endsWith like ilike isNull isNotNull " +
      "equality comparison membership text pattern nullable scalar " +
      "stringOperators numberOperators dateOperators booleanOperators operatorNames " +
      "wireFormatVersion field defineQuery describeQuery validateQuery validateCondition " +
      "toConditions fromConditions allOf anyOf withWhere withOrderBy withPage pageOf " +
      "serializeQuery deserializeQuery";
    expect(Object.keys(entry).toSorted()).toEqual(listed.split(" ").toSorted());
    expect(Object.keys(array)).toEqual(["arrayQuery"]);
  });
});
