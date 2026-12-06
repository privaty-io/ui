import type { StandardSchemaV1 } from "@standard-schema/spec";
import type { FormIssue } from "./types.js";

type Found = readonly FormIssue[] | Promise<readonly FormIssue[]>;

/** A schema that is one function, which says what is wrong with the values. */
export function rules<Values>(find: (values: Values) => Found): StandardSchemaV1<Values, Values> {
  return {
    "~standard": {
      version: 1,
      vendor: "test",
      validate: async (value) => {
        const issues = await find(value as Values);
        if (issues.length === 0) return { value: value as Values };
        return { issues: issues.map(({ path, message }) => ({ message, path: path?.split(".") })) };
      },
    },
  };
}

/** A schema that wants a text at each of these paths. */
export function required<Values extends object>(
  ...paths: (keyof Values & string)[]
): StandardSchemaV1<Values, Values> {
  return rules<Values>((values) =>
    paths
      .filter((path) => (values[path] ?? "") === "")
      .map((path) => ({ path, message: `${path} is required` })),
  );
}

/** What an API answers that refuses these fields, as problem details. */
export function refusal(fields: Record<string, string>): object {
  return {
    status: 422,
    title: "Unprocessable Entity",
    errors: Object.entries(fields).map(([path, message]) => ({
      message,
      location: `body.${path}`,
    })),
  };
}
