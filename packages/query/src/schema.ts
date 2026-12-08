import * as v from "valibot";
import type { QueryPath } from "./issues.js";
import type { QueryMetadata } from "./metadata.js";
import type { Fields, ValidatedQuery } from "./query.js";
import { validateQuery } from "./validate/query.js";

type PathItem = v.UnknownPathItem;

function pathItems(root: unknown, path: QueryPath): [PathItem, ...PathItem[]] | undefined {
  let input = root;
  const items = path.map((key): PathItem => {
    const value: unknown =
      typeof input === "object" && input !== null ? Reflect.get(input, key) : undefined;
    const item: PathItem = { type: "unknown", origin: "value", input, key, value };
    input = value;
    return item;
  });
  const [first, ...rest] = items;
  return first === undefined ? undefined : [first, ...rest];
}

/**
 * The rules of `validateQuery` as a valibot schema, and so a Standard Schema, for a framework
 * that takes one. Its issues carry the path and the message; the code is `validateQuery`'s.
 */
export function schemaOf<F extends Fields>(
  source: QueryMetadata,
): v.GenericSchema<unknown, ValidatedQuery<F>> {
  return v.pipe(
    v.custom<ValidatedQuery<F>>(() => true),
    v.rawCheck(({ dataset, addIssue }) => {
      const checked = validateQuery(source, dataset.value);
      if (checked.valid) return;
      for (const { message, path } of checked.issues) {
        addIssue({ message, path: pathItems(dataset.value, path) });
      }
    }),
  );
}
