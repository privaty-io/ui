import { describe, expect, it } from "vitest";
import { describeQuery, type QueryMetadata } from "./metadata.js";
import { casesOf, definitionOf, productQuery, validationSuites } from "./testing.fixture.js";
import { deserializeQuery, serializeQuery } from "./text.js";

describe("serializeQuery", () => {
  it("writes canonical JSON: members sorted, no whitespace", () => {
    const text = serializeQuery({
      where: { price: { lte: 100, gte: 50 }, name: { contains: "comté" } },
      orderBy: [{ field: "price", direction: "desc" }, { field: "name" }],
      offset: 100,
      limit: 50,
    });
    expect(text).toBe(
      '{"limit":50,"offset":100,"orderBy":[{"direction":"desc","field":"price"},{"field":"name"}],' +
        '"where":{"name":{"contains":"comté"},"price":{"gte":50,"lte":100}}}',
    );
  });

  it("gives equal text for queries that differ in the order of their members alone", () => {
    const first = {
      limit: 10,
      where: { and: [{ name: { eq: "a" } }, { price: { gte: 1, lte: 2 } }] },
    };
    const second = {
      where: { and: [{ name: { eq: "a" } }, { price: { lte: 2, gte: 1 } }] },
      limit: 10,
    };
    expect(serializeQuery(first)).toBe(serializeQuery(second));
    const swapped = {
      limit: 10,
      where: { and: [{ price: { gte: 1, lte: 2 } }, { name: { eq: "a" } }] },
    };
    expect(serializeQuery(swapped)).not.toBe(serializeQuery(first));
  });

  it.for([[undefined], [{}], [{ where: undefined, limit: undefined }]] as const)(
    "gives the empty string for the empty query %o",
    ([query]) => {
      expect(serializeQuery(query)).toBe("");
    },
  );

  it("writes numbers and texts as JSON does, and a member that is undefined not at all", () => {
    const where = {
      price: { in: [1.5, 1e21, -0, 100] },
      name: { eq: 'a"\\\n\u{1F600}', ne: undefined },
    };
    expect(serializeQuery({ where })).toBe(
      '{"where":{"name":{"eq":"a\\"\\\\\\n\u{1F600}"},"price":{"in":[1.5,1e+21,0,100]}}}',
    );
  });
});

describe("deserializeQuery", () => {
  it.for([[null], [undefined], [""]] as const)("reads %o as the valid empty query", ([text]) => {
    expect(deserializeQuery(productQuery, text)).toEqual({ valid: true, query: {} });
  });

  it("refuses a text that is too long before it is parsed", () => {
    const long = `{"where":${" ".repeat(9000)}`;
    const result = deserializeQuery(productQuery, long);
    expect(result.valid ? [] : result.issues.map(({ code }) => code)).toEqual(["text-too-long"]);
  });

  it("gives back every valid query of the fixtures from its own text", () => {
    // A suite with a short limit for texts holds queries whose own text is longer than that.
    const valid = casesOf(validationSuites).filter(
      ([, suite, given]) =>
        given.valid &&
        given.text === undefined &&
        serializeQuery(given.query as never).length <= suite.definition.limits.maxTextLength,
    );
    const failed = valid.filter(([, suite, given]) => {
      const source = definitionOf(suite.definition);
      const read = deserializeQuery(source, serializeQuery(given.query as never));
      return !read.valid || JSON.stringify(read.query) !== serializeAsWritten(given.query);
    });
    expect(valid.length).toBeGreaterThan(80);
    expect(failed.map(([name]) => name)).toEqual([]);
  });

  it("reads from metadata that has been through JSON as from the definition", () => {
    const metadata = JSON.parse(JSON.stringify(describeQuery(productQuery))) as QueryMetadata;
    const text = serializeQuery({ where: { price: { gte: 5 } }, orderBy: [{ field: "name" }] });
    expect(deserializeQuery(metadata, text)).toEqual(deserializeQuery(productQuery, text));
    const refused = deserializeQuery(metadata, '{"where":{"stock":{}}}');
    expect(refused.valid ? [] : refused.issues.map(({ code }) => code)).toEqual(["unknown-field"]);
  });
});

// What reading a canonical text gives, written the plain way: the members come back sorted.
function serializeAsWritten(query: unknown): string {
  return JSON.stringify(JSON.parse(serializeQuery(query as never) || "{}"));
}
