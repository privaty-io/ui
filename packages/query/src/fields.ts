import * as v from "valibot";
import {
  type AnyOperator,
  type DefaultOperators,
  defaultOperators,
  type FieldKind,
  type Operator,
  type OperatorName,
  type OperatorShape,
  operatorTable,
} from "./operators.js";
import { isValueOf } from "./values.js";

/** The TypeScript type of a kind's values. */
export type KindValue<Kind extends FieldKind> = {
  string: string;
  number: number;
  boolean: boolean;
  date: string;
}[Kind];

export interface FieldOptions<
  Kind extends FieldKind,
  Value extends KindValue<Kind> = KindValue<Kind>,
  Operators = undefined,
  Sortable extends boolean = boolean,
> {
  kind: Kind;
  /** In display order: a user interface lists them so and preselects the first. */
  operators?: Operators;
  /** A closed set: operands of `value` and `list` operators must be one of these. */
  allowedValues?: readonly Value[];
  /** A further check on one value. It narrows and never converts. */
  schema?: v.GenericSchema<KindValue<Kind>, Value>;
  /** Whether `orderBy` may name the field. Default `true`. */
  sortable?: Sortable;
}

export interface FieldDefinition<
  Kind extends FieldKind = FieldKind,
  Value extends KindValue<Kind> = KindValue<Kind>,
  Operators extends readonly AnyOperator[] = readonly AnyOperator[],
  Sortable extends boolean = boolean,
> {
  readonly kind: Kind;
  readonly operators: Operators;
  readonly allowedValues: readonly Value[] | undefined;
  readonly schema: v.GenericSchema<KindValue<Kind>, Value> | undefined;
  readonly sortable: Sortable;
}

type Granted<Kind extends FieldKind, Operators> = Operators extends readonly AnyOperator[]
  ? Operators
  : DefaultOperators[Kind];

function passes(schema: v.GenericSchema | undefined, value: unknown): boolean {
  if (schema === undefined) return true;
  try {
    return v.safeParse(schema, value).success;
  } catch {
    return false;
  }
}

function checkOperators(given: FieldDefinition, where: string): void {
  const seen = new Set<string>();
  for (const { name, shape } of given.operators) {
    const row = operatorTable.get(name);
    if (row === undefined) throw new Error(`${where}: "${name}" is no operator.`);
    if (row.shape !== shape) throw new Error(`${where}: "${name}" has the shape "${row.shape}".`);
    if (!row.kinds.includes(given.kind)) {
      throw new Error(`${where}: a ${given.kind} field cannot grant "${name}".`);
    }
    if (seen.has(name)) throw new Error(`${where}: "${name}" is granted twice.`);
    seen.add(name);
  }
}

function checkAllowed(given: FieldDefinition, where: string): void {
  const allowed = given.allowedValues;
  if (allowed === undefined) return;
  if (allowed.length === 0) throw new Error(`${where}: allowedValues must hold a value.`);
  if (new Set(allowed).size !== allowed.length) {
    throw new Error(`${where}: allowedValues holds a value twice.`);
  }
  // The message names the place and never the value: a value may be a customer's.
  allowed.forEach((value, index) => {
    if (!isValueOf(given.kind, value) || !passes(given.schema, value)) {
      throw new Error(`${where}: entry ${index} of allowedValues is no value of the field.`);
    }
  });
}

/** Throws for a field that is no valid part of a definition. `where` starts the message. */
export function checkField(given: FieldDefinition, where: string): void {
  if (!["string", "number", "boolean", "date"].includes(given.kind)) {
    throw new Error(`${where}: "${given.kind}" is no kind.`);
  }
  checkOperators(given, where);
  checkAllowed(given, where);
}

/** Declares one field of a list: its kind, the operators it grants and what its values are. */
export function field<
  Kind extends FieldKind,
  const Value extends KindValue<Kind> = KindValue<Kind>,
  const Operators extends readonly Operator<OperatorName, OperatorShape, Kind>[] | undefined =
    undefined,
  const Sortable extends boolean = true,
>(
  options: FieldOptions<Kind, Value, Operators, Sortable>,
): NoInfer<FieldDefinition<Kind, Value, Granted<Kind, Operators>, Sortable>> {
  // A kind that is none has no default set; `checkField` says so below.
  const usual = Object.hasOwn(defaultOperators, options.kind) ? defaultOperators[options.kind] : [];
  const granted: readonly AnyOperator[] = options.operators ?? usual;
  const made = {
    kind: options.kind,
    operators: Object.freeze([...granted]),
    allowedValues:
      options.allowedValues === undefined ? undefined : Object.freeze([...options.allowedValues]),
    schema: options.schema,
    sortable: options.sortable ?? true,
  };
  checkField(made, "field");
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- the options' types say what was granted and whether it sorts; the object holds exactly that
  return Object.freeze(made) as FieldDefinition<Kind, Value, Granted<Kind, Operators>, Sortable>;
}
