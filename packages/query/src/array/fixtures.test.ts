import { describe, expect, it } from "vitest";
import type { QueryMetadata } from "../metadata.js";
import { describeQuery } from "../metadata.js";
import { operatorNames } from "../operators.js";
import {
  casesOf,
  definitionOf,
  type SemanticsCase,
  semanticsSuites,
  type Suite,
} from "../testing.fixture.js";
import { validateQuery } from "../validate/query.js";
import { arrayQuery } from "./index.js";

const cases = casesOf(semanticsSuites);

function found(source: QueryMetadata, suite: Suite<SemanticsCase>, given: SemanticsCase): number[] {
  const checked = validateQuery(source, given.query);
  if (!checked.valid) throw new Error(`${given.name}: ${JSON.stringify(checked.issues)}`);
  const ids = arrayQuery(source)
    .apply(suite.rows, checked.query)
    .rows.map(({ id }) => id);
  // The ids of a case without an order are a set.
  return given.query.orderBy === undefined ? ids.toSorted((first, second) => first - second) : ids;
}

describe("the semantics fixtures, with a converter made from a definition", () => {
  it.for(cases)("%s", ([, suite, given]) => {
    expect(found(definitionOf(suite.definition), suite, given)).toEqual(given.ids);
  });
});

describe("the semantics fixtures, with a converter made from metadata", () => {
  it.for(cases)("%s", ([, suite, given]) => {
    const facts = JSON.parse(
      JSON.stringify(describeQuery(definitionOf(suite.definition))),
    ) as QueryMetadata;
    expect(found(facts, suite, given)).toEqual(given.ids);
  });
});

describe("what the semantics fixtures cover", () => {
  it("has a case for every operator, and for and, or and not", () => {
    const used = new Set(
      cases.flatMap(([, , given]) => JSON.stringify(given.query).match(/"\w+":/gu) ?? []),
    );
    const asked = [...operatorNames, "and", "or", "not"];
    expect(asked.filter((name) => !used.has(`"${name}":`))).toEqual([]);
  });

  it("gives every case with an order a total one, so that no engine may answer otherwise", () => {
    const loose = cases.filter(([, suite, given]) => {
      const terms = (given.query.orderBy ?? []) as { field: string }[];
      if (terms.length === 0) return false;
      const keys = suite.rows.map((row) =>
        JSON.stringify(terms.map(({ field }) => (row as Record<string, unknown>)[field])),
      );
      return new Set(keys).size !== keys.length;
    });
    expect(loose.map(([name]) => name)).toEqual([]);
  });
});
