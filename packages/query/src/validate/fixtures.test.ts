import * as v from "valibot";
import { describe, expect, it } from "vitest";
import type { QueryValidation } from "../issues.js";
import type { QueryMetadata } from "../metadata.js";
import { operatorNames } from "../operators.js";
import {
  casesOf,
  definitionOf,
  type ValidationCase,
  validationSuites,
} from "../testing.fixture.js";
import { deserializeQuery } from "../text.js";
import { validateQuery } from "./query.js";

const cases = casesOf(validationSuites);

function outcome(source: QueryMetadata, given: ValidationCase): QueryValidation {
  return given.text === undefined
    ? validateQuery(source, given.query)
    : deserializeQuery(source, given.text);
}

function found(result: QueryValidation): unknown {
  return result.valid ? "valid" : result.issues.map(({ code, path }) => ({ code, path }));
}

function expected(given: ValidationCase): unknown {
  return given.valid ? "valid" : [{ code: given.code, path: given.path }];
}

describe("the validation fixtures, against metadata", () => {
  it.for(cases)("%s", ([, suite, given]) => {
    const result = outcome(suite.definition, given);
    expect(found(result)).toEqual(expected(given));
    // A valid query is the input itself: nothing is added, taken away or converted.
    if (result.valid && given.text === undefined) expect(result.query).toBe(given.query);
  });
});

describe("the validation fixtures, against a definition", () => {
  it.for(cases)("%s", ([, suite, given]) => {
    expect(found(outcome(definitionOf(suite.definition), given))).toEqual(expected(given));
  });

  it.for(cases.filter(([, , given]) => given.text === undefined))(
    "the schema of the definition agrees on %s",
    ([, suite, given]) => {
      const { schema } = definitionOf(suite.definition);
      expect(v.safeParse(schema, given.query).success).toBe(given.valid);
    },
  );
});

// The codes of the wire format's issue table.
const issueCodes =
  "not-an-object not-a-list unknown-member missing-member unknown-field operator-not-granted " +
  "invalid-value empty too-deep too-many-conditions list-too-long string-too-long not-sortable " +
  "duplicate-order-field invalid-direction invalid-limit invalid-offset text-too-long malformed-text";

describe("what the fixtures cover", () => {
  const codes = new Set(
    cases.flatMap(([, , given]) => (given.code === undefined ? [] : [given.code])),
  );

  it("has a case for every code of the wire format's issue table, and for no other", () => {
    expect([...codes].toSorted()).toEqual(issueCodes.split(" ").toSorted());
  });

  it("has a valid case for every operator", () => {
    const used = new Set(
      cases
        .filter(([, , given]) => given.valid && given.text === undefined)
        .flatMap(([, , given]) => JSON.stringify(given.query).match(/"\w+":/gu) ?? [])
        .map((member) => member.slice(1, -2)),
    );
    expect(operatorNames.filter((name) => !used.has(name))).toEqual([]);
  });

  it("has every invalid case fail for one reason, with a message that holds no operand", () => {
    const messages = cases
      .filter(([, , given]) => !given.valid)
      .flatMap(([, suite, given]) => {
        const result = outcome(suite.definition, given);
        return result.valid ? [] : result.issues.map(({ message }) => message);
      });
    expect(messages.length).toBe(cases.filter(([, , given]) => !given.valid).length);
    expect(messages.filter((message) => /brie|meat|abcdef|2026|comt/u.test(message))).toEqual([]);
  });
});
