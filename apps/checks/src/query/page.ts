// What the checks of a query state in the address share: a page of the playground's `/query`
// with what it said written down, and what its two tables show.
import type { Browser, BrowserContext, Page } from "playwright";
import { base, until } from "../forms/page.ts";

export { base, until };

export interface Seen {
  context: BrowserContext;
  page: Page;
  /** The warnings and errors of the console, and the errors of the page. */
  problems: string[];
  /** The requests for a load function's data, each with its search. */
  loads: string[];
}

// Firefox says this of every anchored layer that follows a scroll.
const noise = /scroll-linked positioning effect/u;

// A table is found by the mark around it: `driven` holds its rows in the browser, and
// `asked` gets them from the page's load function.
const ASK = `window.list = {
  names(table) {
    const cells = document.querySelectorAll('[data-test="' + table + '"] [data-ui="table.cell"][data-column="name"]');
    return [...cells].map((cell) => cell.textContent.trim());
  },
  sort(table) {
    const header = document.querySelector('[data-test="' + table + '"] [data-ui="table.header"][aria-sort]');
    return header ? header.dataset.column + " " + header.getAttribute("aria-sort") : "none";
  },
  param(name) {
    return new URL(location.href).searchParams.get(name);
  },
  searching(marked) {
    return document.querySelector('[data-test="' + marked + '"] [data-ui="search-input.input"]')?.value;
  },
  focused(marked) {
    const field = document.querySelector('[data-test="' + marked + '"] [data-ui="search-input.input"]');
    return field !== null && document.activeElement === field;
  },
  loading(table) {
    return document.querySelector('[data-test="' + table + '"] [data-ui="table"][data-loading]') !== null;
  },
  live() {
    return document.querySelector("[data-live]") !== null;
  },
};`;

export interface Options {
  /** The page as the server wrote it: no script runs. */
  still?: boolean;
}

/** Opens the playground's `/query` with this search, and waits until its state is live. */
export async function open(browser: Browser, query = "", options: Options = {}): Promise<Seen> {
  const context = await browser.newContext({
    viewport: { width: 1100, height: 900 },
    locale: "en-US",
    javaScriptEnabled: options.still !== true,
  });
  await context.addInitScript(ASK);
  const page = await context.newPage();
  const problems: string[] = [];
  const loads: string[] = [];
  page.on("console", (message) => {
    const worth = message.type() === "warning" || message.type() === "error";
    if (worth && !noise.test(message.text())) problems.push(message.text().slice(0, 240));
  });
  page.on("pageerror", (error) => problems.push(`page error: ${error.message.slice(0, 240)}`));
  page.on("request", (request) => {
    const url = new URL(request.url());
    if (url.pathname.endsWith("__data.json")) loads.push(decodeURIComponent(url.search));
  });
  await page.goto(`${base}/query${query}`, { waitUntil: "load" });
  if (options.still !== true) await until(page, "window.list.live()", 300);
  return { context, page, problems, loads };
}

export function names(page: Page, table: string): Promise<string[]> {
  return page.evaluate<string[]>(`window.list.names("${table}")`);
}

/** Whether the table comes to show these names in its first column. */
export function shows(page: Page, table: string, expected: readonly string[]): Promise<boolean> {
  return until(
    page,
    `JSON.stringify(window.list.names("${table}")) === ${JSON.stringify(JSON.stringify(expected))}`,
  );
}

export function param(page: Page, name: string): Promise<string | null> {
  return page.evaluate<string | null>(`window.list.param("${name}")`);
}

/** Whether the address comes to hold this text in the parameter, or none for `null`. */
export function holds(page: Page, name: string, text: string | null): Promise<boolean> {
  return until(page, `window.list.param("${name}") === ${JSON.stringify(text)}`);
}

export function sortOf(page: Page, table: string): Promise<string> {
  return page.evaluate<string>(`window.list.sort("${table}")`);
}

/** Presses the header of a column, which orders the table by it. */
export async function order(page: Page, table: string, column: string): Promise<void> {
  const header = `[data-test="${table}"] [data-ui="table.header"][data-column="${column}"]`;
  await page.locator(header).getByRole("button").click();
}

export function searchOf(page: Page, marked: string): Promise<string | undefined> {
  return page.evaluate<string | undefined>(`window.list.searching("${marked}")`);
}

export function search(page: Page, marked: string): ReturnType<Page["locator"]> {
  return page.locator(`[data-test="${marked}"] [data-ui="search-input.input"]`);
}
