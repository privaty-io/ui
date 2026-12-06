import { invalid, redirect } from "@sveltejs/kit";
import { form, query } from "$app/server";
import { rowRules, serverRules } from "./order.js";

// How many orders this server has saved since it started. A playground's memory.
let saved = 0;

export const savedCount = query(() => saved);

/** Answers with what it was sent, so the page can show what the names and the kinds came to. */
export const saveOrder = form(serverRules, async (order, issue) => {
  if (order.email === "taken@example.com") invalid(issue.email("Taken"));
  if (order.lines.at(0)?.sku === "none") invalid(issue.lines[0].sku("No such article"));
  if (order.name === "closed") invalid("The list is closed");
  if (order.name === "elsewhere") redirect(303, "/remote-form?came=back");
  saved += 1;
  // The count goes back with the answer: the page asks for nothing a second time.
  await savedCount().refresh();
  return { received: order };
});

/** One row of several: each key is a form of its own. */
export const saveRow = form(rowRules, (row, issue) => {
  if (row.label === "bad") invalid(issue.label("Bad label"));
  return row.label;
});
