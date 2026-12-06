import { describe, expect, it } from "vitest";
import { mapProblemDetails } from "./problem-details.js";
import { toFormIssue } from "./schema.js";

const problem = {
  status: 422,
  title: "Unprocessable Entity",
  detail: "validation failed",
  errors: [
    { message: "expected string", location: "body.name", value: 4 },
    { message: "too short", location: "body.lines[1].sku" },
    { message: "missing", location: "query.page" },
    { message: "no body" },
  ],
};

const read = [
  { path: "name", message: "expected string" },
  { path: "lines.1.sku", message: "too short" },
  { path: null, message: "missing" },
  { path: null, message: "no body" },
];

describe("problem details as issues", () => {
  it("reads each error, with its place in the body as the path of a field", () => {
    expect(mapProblemDetails(problem)).toEqual(read);
  });

  it.for([
    ["an error that holds the body", { status: 422, body: problem }],
    ["one that holds it as data", { data: problem }],
    ["one that holds it as error", { error: problem }],
    ["one whose cause it is", new Error("refused", { cause: problem })],
    ["one that holds the response", { response: { status: 422, data: problem } }],
  ] as const)("finds them in %s", ([, error]) => {
    expect(mapProblemDetails(error)).toEqual(read);
  });

  it.for([
    ["a plain error", new Error("offline")],
    ["a problem without errors", { status: 500, title: "Internal Server Error" }],
    ["a list of errors without a message", { errors: [{ location: "body.name" }] }],
    ["an empty list", { errors: [] }],
    ["nothing", undefined],
    ["a text", "refused"],
  ] as const)("is no refusal of fields: %s", ([, error]) => {
    expect(mapProblemDetails(error)).toBeNull();
  });

  it("takes a member that throws when it is read for one that is not there", () => {
    const hostile = {
      get body(): never {
        throw new Error("already read");
      },
      data: problem,
    };
    expect(mapProblemDetails(hostile)).toEqual(read);
  });
});

describe("an issue of a schema", () => {
  it("has its path dotted, from keys or from segments", () => {
    const path = ["lines", 1, { key: "sku" }];
    expect(toFormIssue({ message: "too short", path })).toEqual({
      path: "lines.1.sku",
      message: "too short",
    });
    expect(toFormIssue({ message: "closed" }).path).toBeNull();
    expect(toFormIssue({ message: "closed", path: [] }).path).toBeNull();
  });
});
