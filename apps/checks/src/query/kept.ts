// The table that keeps its view in the address and holds its rows in the browser: what a
// change writes, what a reload and a server show for it, and an address that holds no view.
import type { Browser } from "playwright";
import type { Tally } from "../tally.ts";
import { names, open, order, param, search, searchOf, shows, sortOf, until } from "./page.ts";

const REFUSED = /the address holds what the definition refuses/u;
const ISSUES = `document.querySelector('[data-test="query-issues"]') !== null`;

interface View {
  text: string;
  rows: string[];
}

/** Orders by revenue and searches, and says what the address and the table then hold. */
async function changed(tally: Tally, name: string, browser: Browser): Promise<View> {
  const seen = await open(browser);
  const { page } = seen;
  const first = await names(page, "driven");
  const entries = await page.evaluate<number>("history.length");
  tally.check(
    `${name}: the view a page starts with is in no address`,
    first.length === 5 && (await param(page, "q")) === null,
    { first, q: await param(page, "q") },
  );
  await order(page, "driven", "revenue");
  const ordered = await until(page, `window.list.param("q")?.includes('"field":"revenue"')`);
  tally.check(`${name}: an order a header asks for is written to the address`, ordered, {
    q: await param(page, "q"),
    sort: await sortOf(page, "driven"),
  });
  await search(page, "controls").fill("a");
  const sought = await until(page, `window.list.param("q")?.includes('"contains":"a"')`);
  tally.check(
    `${name}: a search is written once the typing rests, and the field keeps the focus`,
    sought && (await page.evaluate<boolean>(`window.list.focused("controls")`)),
    { q: await param(page, "q"), value: await searchOf(page, "controls") },
  );
  tally.check(
    `${name}: a change replaces the entry, and asks the load function of another view nothing`,
    (await page.evaluate<number>("history.length")) === entries && seen.loads.length === 0,
    { entries, now: await page.evaluate<number>("history.length"), loads: seen.loads },
  );
  const view = { text: (await param(page, "q")) ?? "", rows: await names(page, "driven") };
  await page.reload({ waitUntil: "load" });
  await until(page, "window.list.live()", 300);
  tally.check(
    `${name}: a reload shows the view again, and nothing differs as the page hydrates`,
    (await shows(page, "driven", view.rows)) &&
      (await searchOf(page, "controls")) === "a" &&
      seen.problems.length === 0,
    { rows: await names(page, "driven"), problems: seen.problems },
  );
  await seen.context.close();
  return view;
}

/** The view of a link, as the server writes it: no script runs. */
async function served(tally: Tally, name: string, browser: Browser, view: View): Promise<void> {
  const seen = await open(browser, `?q=${encodeURIComponent(view.text)}`, { still: true });
  const rows = await names(seen.page, "driven");
  tally.check(
    `${name}: a server writes the rows, the order and the search of the view in a link`,
    JSON.stringify(rows) === JSON.stringify(view.rows) &&
      (await sortOf(seen.page, "driven")).startsWith("revenue") &&
      (await searchOf(seen.page, "controls")) === "a",
    { rows, expected: view.rows, sort: await sortOf(seen.page, "driven") },
  );
  await seen.context.close();
}

/** An address that holds what the definition refuses: an old bookmark, a hand that typed. */
async function refused(tally: Tally, name: string, browser: Browser): Promise<void> {
  const usual = await open(browser);
  const first = await names(usual.page, "driven");
  await usual.context.close();
  const seen = await open(browser, "?q=nonsense");
  const { page } = seen;
  const others = seen.problems.filter((problem) => !REFUSED.test(problem));
  tally.check(
    `${name}: an address that holds no view gives the view the page starts with, and says so`,
    (await shows(page, "driven", first)) &&
      (await page.evaluate<boolean>(ISSUES)) &&
      (await param(page, "q")) === "nonsense" &&
      others.length === 0,
    { rows: await names(page, "driven"), q: await param(page, "q"), others },
  );
  await order(page, "driven", "revenue");
  tally.check(
    `${name}: the next change of the view writes over it`,
    (await until(page, `window.list.param("q")?.includes('"field":"revenue"')`)) &&
      (await until(page, `!(${ISSUES})`)),
    { q: await param(page, "q") },
  );
  await seen.context.close();
}

export async function keptView(tally: Tally, name: string, browser: Browser): Promise<void> {
  const view = await changed(tally, name, browser);
  await served(tally, name, browser, view);
  await refused(tally, name, browser);
}
