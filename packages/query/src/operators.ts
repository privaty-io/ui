export type FieldKind = "string" | "number" | "boolean" | "date";
export type OperatorShape = "value" | "list" | "text" | "flag";
export type OperatorName =
  | "eq"
  | "ne"
  | "gt"
  | "gte"
  | "lt"
  | "lte"
  | "in"
  | "notIn"
  | "contains"
  | "startsWith"
  | "endsWith"
  | "like"
  | "ilike"
  | "isNull"
  | "isNotNull";

export interface Operator<
  Name extends OperatorName = OperatorName,
  Shape extends OperatorShape = OperatorShape,
  in Kind extends FieldKind = FieldKind,
> {
  readonly name: Name;
  readonly shape: Shape;
  // Never there at runtime. It carries the kinds that may grant the operator, the other way
  // round, so that an operator of every kind fits a field of one kind and `contains` fits no
  // number field.
  readonly kinds?: (kind: Kind) => void;
}

/** An operator whatever kinds may grant it: what a list of any field's operators holds. */
export type AnyOperator = Operator<OperatorName, OperatorShape, never>;

type Ordered = "string" | "number" | "date";

const every: readonly FieldKind[] = ["string", "number", "boolean", "date"];
const ordered: readonly FieldKind[] = ["string", "number", "date"];
const strings: readonly FieldKind[] = ["string"];

/** The wire format's operator table: the shape of each operator and the kinds that grant it. */
export const operatorTable: ReadonlyMap<
  string,
  { readonly shape: OperatorShape; readonly kinds: readonly FieldKind[] }
> = new Map([
  ["eq", { shape: "value", kinds: every }],
  ["ne", { shape: "value", kinds: every }],
  ["gt", { shape: "value", kinds: ordered }],
  ["gte", { shape: "value", kinds: ordered }],
  ["lt", { shape: "value", kinds: ordered }],
  ["lte", { shape: "value", kinds: ordered }],
  ["in", { shape: "list", kinds: every }],
  ["notIn", { shape: "list", kinds: every }],
  ["contains", { shape: "text", kinds: strings }],
  ["startsWith", { shape: "text", kinds: strings }],
  ["endsWith", { shape: "text", kinds: strings }],
  ["like", { shape: "text", kinds: strings }],
  ["ilike", { shape: "text", kinds: strings }],
  ["isNull", { shape: "flag", kinds: every }],
  ["isNotNull", { shape: "flag", kinds: every }],
]);

/** In the order of the wire format's operator table. */
export const operatorNames: readonly OperatorName[] = Object.freeze([
  "eq",
  "ne",
  "gt",
  "gte",
  "lt",
  "lte",
  "in",
  "notIn",
  "contains",
  "startsWith",
  "endsWith",
  "like",
  "ilike",
  "isNull",
  "isNotNull",
]);

/** The wire-format version this package implements. */
export const wireFormatVersion = 1;

function operator<
  Name extends OperatorName,
  Shape extends OperatorShape,
  Kind extends FieldKind = FieldKind,
>(name: Name, shape: Shape): Operator<Name, Shape, Kind> {
  return Object.freeze({ name, shape });
}

export const eq = operator("eq", "value");
export const ne = operator("ne", "value");
export const gt = operator<"gt", "value", Ordered>("gt", "value");
export const gte = operator<"gte", "value", Ordered>("gte", "value");
export const lt = operator<"lt", "value", Ordered>("lt", "value");
export const lte = operator<"lte", "value", Ordered>("lte", "value");
/** `in` on the wire: the word is reserved in JavaScript. */
export const isIn = operator("in", "list");
export const notIn = operator("notIn", "list");
export const contains = operator<"contains", "text", "string">("contains", "text");
export const startsWith = operator<"startsWith", "text", "string">("startsWith", "text");
export const endsWith = operator<"endsWith", "text", "string">("endsWith", "text");
/** The operand is the pattern, wildcards included. Grant it knowingly. */
export const like = operator<"like", "text", "string">("like", "text");
export const ilike = operator<"ilike", "text", "string">("ilike", "text");
export const isNull = operator("isNull", "flag");
export const isNotNull = operator("isNotNull", "flag");

// Capability sets, to spread into a field's `operators`. Their order is the order a user
// interface lists them in.
export const equality = Object.freeze([eq, ne] as const);
export const comparison = Object.freeze([gt, gte, lt, lte] as const);
export const membership = Object.freeze([isIn, notIn] as const);
export const text = Object.freeze([contains, startsWith, endsWith] as const);
export const pattern = Object.freeze([like, ilike] as const);
export const nullable = Object.freeze([isNull, isNotNull] as const);
export const scalar = Object.freeze([...equality, ...membership] as const);

// What a field of each kind grants when it lists no operators. None of them holds `pattern` or
// `nullable`: those are granted by whoever knows the field.
export const stringOperators = Object.freeze([...text, ...equality, ...membership] as const);
export const numberOperators = Object.freeze([...equality, ...comparison, ...membership] as const);
export const dateOperators = Object.freeze([...equality, ...comparison] as const);
export const booleanOperators = Object.freeze([...equality] as const);

export interface DefaultOperators {
  string: typeof stringOperators;
  number: typeof numberOperators;
  boolean: typeof booleanOperators;
  date: typeof dateOperators;
}

export const defaultOperators: { readonly [Kind in FieldKind]: DefaultOperators[Kind] } =
  Object.freeze({
    string: stringOperators,
    number: numberOperators,
    boolean: booleanOperators,
    date: dateOperators,
  });
