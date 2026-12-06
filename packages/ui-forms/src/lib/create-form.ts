import type { StandardSchemaV1 } from "@standard-schema/spec";
import { FunctionBackend } from "./backend/function-backend.svelte.js";
import type { FormErrorMapper } from "./backend/types.js";
import { FormController } from "./controller/controller.js";

export interface FormOptions<Values, Result> {
  /** The starting value of every field. It gives the form its fields and their types. */
  initialValues: Values;
  /** Sends the values. Resolve on success, reject on anything else. Called in the browser only. */
  submit: (values: Values) => Result | Promise<Result>;
  /** Rules checked in the browser, for an answer at once. The API stays the judge. */
  schema?: StandardSchemaV1<Values, unknown>;
  /** Reads a rejected submit as issues. Default: `form.mapError` of the config. */
  mapError?: FormErrorMapper;
  /** The id of the form's element. Build it from the component's `$props.id()`. */
  id?: string;
}

/**
 * A form that submits by calling a function: a call of a generated API client, a `fetch`. The
 * controller holds the values in their own types, and `submit` is handed a copy of them.
 *
 * Where a starting value does not say its type (`price: null`), give the type:
 * `createForm<ItemInput>(…)`.
 */
export function createForm<Values extends object, Result = unknown>(
  options: FormOptions<Values, Result>,
): FormController<Values, Result> {
  const { submit, schema, mapError } = options;
  const backend = new FunctionBackend<Values, Result>({ submit, schema, mapError });
  return new FormController(backend, { initialValues: options.initialValues, id: options.id });
}
