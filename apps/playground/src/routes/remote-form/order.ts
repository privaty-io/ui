import type { StandardSchemaV1 } from "@standard-schema/spec";

// What the remote form of this page takes, and its rules. The server's are stricter than the
// browser's, so that an issue of the server's own schema can be seen at its field.

// A type, as a schema infers one: an interface is no input of a remote form to SvelteKit.
// eslint-disable-next-line @typescript-eslint/consistent-type-definitions
export type Order = {
  team: number;
  name: string;
  email: string;
  plan: string;
  seats?: number;
  from?: string;
  news?: boolean;
  ids?: number[];
  lines: { sku: string }[];
};

// eslint-disable-next-line @typescript-eslint/consistent-type-definitions
export type Row = { label: string };

export const blank: Partial<Order> = { team: 7, plan: "free", lines: [{ sku: "" }] };

export const plans = [
  { value: "free", label: "Free" },
  { value: "pro", label: "Pro" },
];

export const articles = [
  { value: 4, label: "Four" },
  { value: 12, label: "Twelve" },
  { value: 31, label: "Thirty-one" },
];

type Issue = StandardSchemaV1.Issue;

function problems(order: Partial<Order>, strict: boolean): Issue[] {
  const found: Issue[] = [];
  const name = order.name ?? "";
  if (name === "") found.push({ message: "name is required", path: ["name"] });
  else if (strict && name.length < 2) found.push({ message: "name is too short", path: ["name"] });
  if (!(order.email ?? "").includes("@")) {
    found.push({ message: "email is no address", path: ["email"] });
  }
  return found;
}

function schema<Shape>(find: (value: Shape) => Issue[]): StandardSchemaV1<Shape, Shape> {
  return {
    "~standard": {
      version: 1,
      vendor: "playground",
      validate: (value) => {
        // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- the rules read every key as possibly missing
        const given = value as Shape;
        const issues = find(given);
        return issues.length > 0 ? { issues } : { value: given };
      },
    },
  };
}

export const browserRules = schema<Order>((order) => problems(order, false));
export const serverRules = schema<Order>((order) => problems(order, true));
export const rowRules = schema<Row>(() => []);
