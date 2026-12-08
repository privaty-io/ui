import type * as v from "valibot";
import { checkField } from "./fields.js";
import { type QueryLimits, resolveLimits } from "./limits.js";
import { wireFormatVersion } from "./operators.js";
import type { Fields, ValidatedQuery } from "./query.js";
import { schemaOf } from "./schema.js";
import { isFieldName } from "./values.js";

export interface QueryDefinition<F extends Fields = Fields> {
  /** The wire-format version the definition speaks. */
  readonly version: 1;
  /** By the name each field has on the wire. */
  readonly fields: F;
  readonly limits: Readonly<Required<QueryLimits>>;
  /** Validates untrusted input, for a framework that takes a schema. */
  readonly schema: v.GenericSchema<unknown, ValidatedQuery<F>>;
}

/**
 * What can be asked of one list. Written once, in code a browser and a server share, and never
 * changed afterwards. A mistake in it throws here, naming the field.
 */
export function defineQuery<F extends Fields>(fields: F, limits?: QueryLimits): QueryDefinition<F> {
  for (const [name, field] of Object.entries(fields)) {
    if (!isFieldName(name)) {
      throw new Error(
        `defineQuery: "${name}" is no field name. A name is a letter followed by letters, ` +
          'digits or underscores, 64 characters at most, and none of "and", "or" and "not".',
      );
    }
    checkField(field, `defineQuery, field "${name}"`);
    Object.freeze(field.operators);
    Object.freeze(field.allowedValues);
    Object.freeze(field);
  }
  const facts = {
    version: wireFormatVersion,
    fields: Object.freeze({ ...fields }),
    limits: resolveLimits(limits),
  } as const;
  return Object.freeze({ ...facts, schema: schemaOf<F>(facts) });
}
