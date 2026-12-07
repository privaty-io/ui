import { invalid } from "@sveltejs/kit";
import { command, form, query } from "$app/server";
import { productOf, productRules, starting, type ProductInput } from "./product.js";

// What this server holds of the products. A playground's memory: it starts again with the
// server, and every visitor writes to the same list.
let products = starting;
let last = starting.length;

export const listProducts = query(() => products);

const taken = (input: ProductInput): boolean =>
  products.some((held) => held.name === input.name && held.id !== input.id);

/** Refuses a name another product has, and a price over 500 as a whole. */
export const createProduct = form(productRules, async (input, issue) => {
  if (taken(input)) invalid(issue.name("Another product has that name"));
  if ((input.price ?? 0) > 500) invalid("Nothing in this list costs more than 500");
  last += 1;
  products = [...products, productOf(input, last)];
  await listProducts().refresh();
});

/** One form for each row: `updateProduct.for(id)`. The id comes back in a hidden input. */
export const updateProduct = form(productRules, async (input, issue) => {
  if (taken(input)) invalid(issue.name("Another product has that name"));
  if ((input.price ?? 0) > 500) invalid("Nothing in this list costs more than 500");
  products = products.map((held) => (held.id === input.id ? productOf(input, held.id) : held));
  await listProducts().refresh();
});

/** The list as the server started with it. */
export const startOver = command(async () => {
  products = starting;
  last = starting.length;
  await listProducts().refresh();
});
