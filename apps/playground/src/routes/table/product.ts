import type { StandardSchemaV1 } from "@standard-schema/spec";

// The products the table's page saves with the framework's own remote form, and their rules.

export interface Product {
  id: number;
  name: string;
  price: number | null;
  stocked: boolean;
  tags: string[];
  from: string | null;
  to: string | null;
}

// A type, as a schema infers one: an interface is no input of a remote form to SvelteKit.
// eslint-disable-next-line @typescript-eslint/consistent-type-definitions
export type ProductInput = {
  id?: number;
  name: string;
  price?: number;
  stocked?: boolean;
  tags?: string[];
  from?: string;
  to?: string;
};

export const tagNames = ["local", "organic", "seasonal", "fragile"];

export const starting: Product[] = [
  { id: 1, name: "Rye flour", price: 24, stocked: true, tags: ["organic"], from: null, to: null },
  {
    id: 2,
    name: "Heather honey",
    price: 89,
    stocked: true,
    tags: ["local", "organic"],
    from: "2027-07-01",
    to: "2027-10-31",
  },
  {
    id: 3,
    name: "Apple juice",
    price: 32,
    stocked: false,
    tags: ["local", "seasonal"],
    from: "2027-09-01",
    to: "2028-02-28",
  },
  { id: 4, name: "Sea salt", price: 18, stocked: true, tags: [], from: null, to: null },
];

// A date control that is empty sends an empty text.
const dayOf = (text: string | undefined): string | null =>
  text === undefined || text === "" ? null : text;

export function productOf(input: ProductInput, id: number): Product {
  return {
    id,
    name: input.name,
    price: input.price ?? null,
    stocked: input.stocked ?? false,
    tags: input.tags ?? [],
    from: dayOf(input.from),
    to: dayOf(input.to),
  };
}

/** The same in the browser and on the server: a name, and a price that is no debt. */
export const productRules: StandardSchemaV1<ProductInput, ProductInput> = {
  "~standard": {
    version: 1,
    vendor: "playground",
    validate(value) {
      // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- the rules read every key as possibly missing
      const given = value as Partial<ProductInput>;
      const issues = [
        ...((given.name ?? "").trim() === ""
          ? [{ message: "A product needs a name", path: ["name"] }]
          : []),
        ...((given.price ?? 0) < 0 ? [{ message: "No less than nothing", path: ["price"] }] : []),
      ];
      // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- with a name it is a product's input
      return issues.length > 0 ? { issues } : { value: given as ProductInput };
    },
  },
};
