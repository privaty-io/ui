// The values of a form, read and written by dotted path. A segment of digits is a place in a
// list (`months.0.value`).

const place = /^\d+$/u;
const refused = new Set(["__proto__", "prototype", "constructor"]);

function isHolder(value: unknown): value is object {
  return typeof value === "object" && value !== null;
}

function isPlain(value: unknown): value is Record<string, unknown> {
  return (
    isHolder(value) && !Array.isArray(value) && Object.getPrototypeOf(value) === Object.prototype
  );
}

export function readAt(root: unknown, path: string): unknown {
  let current = root;
  for (const segment of path.split(".")) {
    if (!isHolder(current) || refused.has(segment)) return undefined;
    current = Reflect.get(current, segment);
  }
  return current;
}

/** Writes `value` at `path`, making the lists and objects on the way that are not there yet. */
export function writeAt(root: object, path: string, value: unknown): void {
  const segments = path.split(".");
  if (segments.some((segment) => refused.has(segment))) return;
  let holder = root;
  for (const [at, segment] of segments.slice(0, -1).entries()) {
    if (!isHolder(Reflect.get(holder, segment))) {
      Reflect.set(holder, segment, place.test(segments.at(at + 1) ?? "") ? [] : {});
    }
    // Read back: on reactive state, what was stored is not what is handed out.
    const next: unknown = Reflect.get(holder, segment);
    if (!isHolder(next)) return;
    holder = next;
  }
  Reflect.set(holder, segments.at(-1) ?? "", value);
}

/** Whether a value is what a control reports as empty: for a form, they are all one value. */
export function isEmpty(value: unknown): boolean {
  if (Array.isArray(value)) return value.length === 0;
  return value === undefined || value === null || value === "" || value === false;
}

function sameList(first: readonly unknown[], second: readonly unknown[]): boolean {
  return first.length === second.length && first.every((entry, at) => Object.is(entry, second[at]));
}

/** Whether two values of a field are the same to the user: empty is empty, lists go by entry. */
export function sameValue(first: unknown, second: unknown): boolean {
  if (isEmpty(first) || isEmpty(second)) return isEmpty(first) && isEmpty(second);
  if (Array.isArray(first) && Array.isArray(second)) return sameList(first, second);
  return Object.is(first, second);
}

/**
 * A copy of values that shares no object and no list with them. What is neither (a date, a
 * file) is kept as it is: nothing writes into those.
 */
export function copyOf(value: unknown): unknown {
  if (Array.isArray(value)) return value.map((entry: unknown) => copyOf(entry));
  if (!isPlain(value)) return value;
  return Object.fromEntries(Object.entries(value).map(([key, held]) => [key, copyOf(held)]));
}

/**
 * `over` laid over `base`: an object goes key by key, anything else replaces what was there. A
 * key given as `undefined` counts as not given.
 */
export function mergeOver(base: unknown, over: unknown): unknown {
  if (!isPlain(base) || !isPlain(over)) return over;
  const result: Record<string, unknown> = { ...base };
  for (const [key, value] of Object.entries(over)) {
    if (value !== undefined && !refused.has(key)) result[key] = mergeOver(result[key], value);
  }
  return result;
}

/** What a value says of its kind, for a path nothing is wired to. */
export function kindOf(
  value: unknown,
): "string" | "number" | "boolean" | "string-list" | "number-list" {
  if (typeof value === "number") return "number";
  if (typeof value === "boolean") return "boolean";
  if (!Array.isArray(value)) return "string";
  return typeof value[0] === "number" ? "number-list" : "string-list";
}

/** The paths an object of values names, and what it has at each: an object goes key by key. */
export function leavesOf(values: unknown, prefix = ""): [path: string, value: unknown][] {
  if (!isPlain(values)) return prefix === "" || values === undefined ? [] : [[prefix, values]];
  return Object.entries(values).flatMap(([key, value]) =>
    leavesOf(value, prefix === "" ? key : `${prefix}.${key}`),
  );
}
