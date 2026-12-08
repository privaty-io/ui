// The table whose rows the page's load function fetches for the view in the address: each
// change is a step in the history, and a step back or forward is followed by the state.
import type { Browser, Page } from "playwright";
import type { Tally } from "../tally.ts";
import {
  holds,
  names,
  open,
  order,
  param,
  search,
  searchOf,
  shows,
  sortOf,
  until,
} from "./page.ts";

interface Step {
  text: string | null;
  rows: string[];
}

const here = async (page: Page): Promise<Step> => ({
  text: await param(page, "api"),
  rows: await names(page, "asked"),
});

const ascending = (rows: readonly string[]): boolean =>
  rows.every((row, index) => index === 0 || (rows[index - 1] ?? "") <= row);

/** Orders by name, then searches: two steps, each fetched by the load function. */
async function stepped(tally: Tally, name: string, page: Page, loads: string[]): Promise<Step[]> {
  const start = await here(page);
  const entries = await page.evaluate<number>("history.length");
  await order(page, "asked", "name");
  const loading = await until(page, `window.list.loading("asked")`, 30);
  const stays = JSON.stringify(await names(page, "asked")) === JSON.stringify(start.rows);
  await until(page, `window.list.param("api")?.includes('"field":"name"')`);
  await until(page, `!window.list.loading("asked")`);
  const ordered = await here(page);
  tally.check(
    `${name}: an order goes to the address, and the table says it is loading over the rows it has`,
    loading && stays && ordered.rows.length === 5 && ascending(ordered.rows),
    { loading, stays, ordered },
  );
  // The page is scrolled, with the field still in view: a navigation that resets would go
  // back to the top.
  await page.evaluate("window.scrollTo(0, 240)");
  const scrolled = await page.evaluate<number>("scrollY");
  await search(page, "asked-controls").fill("ko");
  await until(page, `window.list.param("api")?.includes('"contains":"ko"')`);
  await until(page, `!window.list.loading("asked")`);
  const sought = await here(page);
  tally.check(
    `${name}: a search fetches its rows, and leaves the focus and the scroll position alone`,
    sought.rows.length > 0 &&
      sought.rows.every((row) => row.toLowerCase().includes("ko")) &&
      (await page.evaluate<boolean>(`window.list.focused("asked-controls")`)) &&
      scrolled > 0 &&
      (await page.evaluate<number>("scrollY")) === scrolled,
    { sought, scrolled, now: await page.evaluate<number>("scrollY") },
  );
  tally.check(
    `${name}: each change is a step in the history, and one request to the load function`,
    (await page.evaluate<number>("history.length")) === entries + 2 && loads.length === 2,
    { entries, now: await page.evaluate<number>("history.length"), loads },
  );
  return [start, ordered, sought];
}

/** Back twice and forward once: the state follows the address, and the rows the load. */
async function walked(tally: Tally, name: string, page: Page, steps: Step[]): Promise<void> {
  const [start, ordered] = steps;
  if (start === undefined || ordered === undefined) return;
  await page.goBack();
  tally.check(
    `${name}: a step back returns to the view before: its rows, its order and no search`,
    (await holds(page, "api", ordered.text)) &&
      (await shows(page, "asked", ordered.rows)) &&
      (await until(page, `window.list.searching("asked-controls") === ""`)) &&
      (await sortOf(page, "asked")) === "name ascending",
    { now: await here(page), search: await searchOf(page, "asked-controls") },
  );
  await page.goBack();
  tally.check(
    `${name}: another returns to the view the page starts with, and a clean address`,
    (await holds(page, "api", null)) &&
      (await shows(page, "asked", start.rows)) &&
      (await until(page, `window.list.sort("asked") === "revenue descending"`)),
    { now: await here(page), sort: await sortOf(page, "asked") },
  );
  await page.goForward();
  tally.check(
    `${name}: a step forward is followed as well`,
    (await holds(page, "api", ordered.text)) && (await shows(page, "asked", ordered.rows)),
    { now: await here(page) },
  );
}

export async function fetchedRows(tally: Tally, name: string, browser: Browser): Promise<void> {
  const seen = await open(browser);
  const steps = await stepped(tally, name, seen.page, seen.loads);
  await walked(tally, name, seen.page, steps);
  tally.check(`${name}: the page said nothing on the way`, seen.problems.length === 0, {
    problems: seen.problems,
  });
  await seen.context.close();
  const sought = steps.at(2);
  if (sought?.text === null || sought === undefined) return;
  // A link to the view, as the server writes it: the load function fetched for the address.
  const still = await open(browser, `?api=${encodeURIComponent(sought.text)}`, { still: true });
  const rows = await names(still.page, "asked");
  tally.check(
    `${name}: a server writes the rows its load function fetched for the view in a link`,
    JSON.stringify(rows) === JSON.stringify(sought.rows) &&
      (await searchOf(still.page, "asked-controls")) === "ko",
    { rows, expected: sought.rows },
  );
  await still.context.close();
}
