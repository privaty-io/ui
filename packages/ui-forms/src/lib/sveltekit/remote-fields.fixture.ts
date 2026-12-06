// The half of a remote form that is about its data, written after SvelteKit 3.4.0
// (`runtime/form-utils.js`): how a name is read, how form data becomes values, and the proxy
// of the fields. A fake that reads a name another way would pass a backend the framework refuses.

export interface Issue {
  name: string;
  path: (string | number)[];
  message: string;
  server: boolean;
}

export interface FieldContext {
  formId: string;
  get: () => Record<string, unknown>;
  set: (path: (string | number)[], value: unknown) => void;
  issues: () => Issue[];
}

type Data = Record<string, unknown>;

function parseKey(formId: string, key: string) {
  const suffix = `/${formId}`;
  if (!key.endsWith(suffix)) throw new Error(`form_field_unbound: ${key}`);
  let name = key.slice(0, -suffix.length);
  let type: "number" | "boolean" | null = null;
  if (name.startsWith("n:")) type = "number";
  else if (name.startsWith("b:")) type = "boolean";
  if (type !== null) name = name.slice(2);
  const isArray = name.endsWith("[]");
  return { name: isArray ? name.slice(0, -2) : name, type, isArray };
}

function coerce(type: "number" | "boolean" | null, value: string): unknown {
  if (type === "number") return value === "" ? undefined : Number(value);
  return type === "boolean" ? value === "on" : value;
}

export function splitPath(name: string): string[] {
  return name.split(/\.|\[|\]/u).filter((segment) => segment !== "");
}

export function deepGet(object: unknown, path: (string | number)[]): unknown {
  let current = object;
  for (const key of path) {
    if (typeof current !== "object" || current === null) return undefined;
    current = (current as Data)[key];
  }
  return current;
}

export function deepSet(object: Data, path: string[], value: unknown): void {
  let current = object;
  for (const [at, key] of path.slice(0, -1).entries()) {
    current[key] ??= /^\d+$/u.test(path[at + 1] ?? "") ? [] : {};
    current = current[key] as Data;
  }
  current[path.at(-1) ?? ""] = value;
}

/** What the framework makes of form data. It throws for a name it did not make. */
export function convert(formId: string, data: FormData): Data {
  const result: Data = {};
  for (const key of new Set(data.keys())) {
    const field = parseKey(formId, key);
    const entries = data.getAll(key).filter((entry) => typeof entry === "string");
    if (entries.length > 1 && !field.isArray) throw new Error(`form_field_duplicate: ${key}`);
    const first = entries.at(0);
    if (field.isArray) {
      deepSet(
        result,
        splitPath(field.name),
        entries.map((entry) => coerce(field.type, entry)),
      );
    } else if (first !== undefined) {
      deepSet(result, splitPath(field.name), coerce(field.type, first));
    }
  }
  return result;
}

export function nameOfPath(path: (string | number)[]): string {
  let name = "";
  for (const segment of path) {
    if (typeof segment === "number") name += `[${segment}]`;
    else name += name === "" ? segment : `.${segment}`;
  }
  return name;
}

function prefixOf(type: string, isArray: boolean): string {
  if (type === "number" || type === "range") return "n:";
  return type === "checkbox" && !isArray ? "b:" : "";
}

function method(context: FieldContext, path: (string | number)[], prop: string): unknown {
  const key = nameOfPath(path);
  if (prop === "set") {
    return (value: unknown) => {
      context.set(path, value);
    };
  }
  if (prop === "value") return () => deepGet(context.get(), path);
  if (prop === "allIssues") {
    return () => {
      const under = context
        .issues()
        .filter((issue) => key === "" || nameOfPath(issue.path.slice(0, path.length)) === key);
      return under.length === 0
        ? undefined
        : under.map(({ path: at, message }) => ({ path: at, message }));
    };
  }
  if (prop !== "as") return {};
  return (type: string, option?: unknown) => {
    const isArray =
      type === "select multiple" || (type === "checkbox" && typeof option === "string");
    return { name: `${prefixOf(type, isArray)}${key}${isArray ? "[]" : ""}/${context.formId}` };
  };
}

/** The `fields` of a remote form: a field for whatever is asked of it. */
export function fieldProxy(
  context: FieldContext,
  target: unknown = {},
  path: (string | number)[] = [],
): unknown {
  return new Proxy(target as object, {
    get(_target, prop) {
      if (typeof prop === "symbol") {
        const own: unknown = Reflect.get(_target, prop);
        return own;
      }
      const next = [...path, /^\d+$/u.test(prop) ? Number(prop) : prop];
      return fieldProxy(context, method(context, path, prop), next);
    },
  });
}
