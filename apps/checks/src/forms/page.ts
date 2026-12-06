// What the checks of the forms package share: a page of the playground with what it said and
// sent written down, and what a form in it shows.
import type { Browser, BrowserContext, Locator, Page } from "playwright";
import { pause } from "../in-turn.ts";

export const base = process.env.PLAYGROUND ?? "http://127.0.0.1:4174";

export interface Seen {
  context: BrowserContext;
  page: Page;
  /** The warnings and errors of the console, and the errors of the page. */
  problems: string[];
  /** What went to a remote function, in order: `post` (a form) or `query`. */
  calls: string[];
  /** The markup the server sent. */
  served: string;
}

// Firefox says this of every anchored layer that follows a scroll.
const noise = /scroll-linked positioning effect/u;

// What a check asks of a form in the page. A field is found by the text of its label, without
// its marker.
const ASK = `window.asked = {
  field(form, label) {
    const fields = [...document.querySelectorAll('[data-test="' + form + '"] [data-field]')];
    return fields.find((field) => {
      const copy = field.querySelector('[data-ui="field.label"]')?.cloneNode(true);
      copy?.querySelector('[data-ui="field.marker"]')?.remove();
      return copy?.textContent.trim() === label;
    });
  },
  error(form, label) {
    return this.field(form, label)?.querySelector('[data-ui="field.error"]')?.textContent.trim() ?? "";
  },
  focused(form, label) {
    return this.field(form, label)?.contains(document.activeElement) ?? false;
  },
  flags(name) {
    const on = document.querySelectorAll('[data-test="' + name + '-state"] [data-on]');
    return [...on].map((badge) => badge.dataset.flag);
  },
  text(selector) {
    return document.querySelector(selector)?.textContent.trim() ?? "";
  },
  live() {
    return document.querySelector("[data-live]") !== null;
  },
};`;

function listen(page: Page, problems: string[], calls: string[]): void {
  page.on("console", (message) => {
    const worth = message.type() === "warning" || message.type() === "error";
    if (worth && !noise.test(message.text())) problems.push(message.text().slice(0, 240));
  });
  page.on("pageerror", (error) => problems.push(`page error: ${error.message.slice(0, 240)}`));
  page.on("request", (request) => {
    // A browser does not hand over the body of a post: a check of an edit and a submit look alike.
    if (!request.url().includes("/_app/remote/")) return;
    calls.push(request.method() === "POST" ? "post" : "query");
  });
}

/** Whether `expression` comes true in the page, within five seconds unless told otherwise. */
export async function until(page: Page, expression: string, tries = 50): Promise<boolean> {
  if (await page.evaluate<boolean>(expression)) return true;
  if (tries <= 0) return false;
  await pause(100);
  return until(page, expression, tries - 1);
}

/**
 * Opens a page of the playground. With `hold`, no script of the page runs until that settles,
 * and the page is handed over as the server wrote it.
 */
export async function open(browser: Browser, path: string, hold?: Promise<void>): Promise<Seen> {
  const context = await browser.newContext({
    viewport: { width: 1100, height: 900 },
    locale: "en-US",
  });
  await context.addInitScript(ASK);
  if (hold) {
    await context.route("**/*", async (route) => {
      if (route.request().resourceType() === "script") await hold;
      await route.continue();
    });
  }
  const page = await context.newPage();
  const problems: string[] = [];
  const calls: string[] = [];
  listen(page, problems, calls);
  const response = await page.goto(`${base}${path}`, { waitUntil: hold ? "commit" : "load" });
  const served = (await response?.text()) ?? "";
  // A dev server compiles a page when it is first asked for.
  if (!hold) await until(page, "window.asked.live()", 300);
  return { context, page, problems, calls, served };
}

export function formOf(page: Page, name: string): Locator {
  return page.locator(`[data-test="${name}"]`);
}

/** A text field of a form, by its name: a label with a marker is no exact label. */
export function box(page: Page, name: string, label: string): Locator {
  return formOf(page, name).getByRole("textbox", { name: label, exact: true });
}

/** Types into a text field and leaves it. */
export async function enter(page: Page, name: string, label: string, text: string): Promise<void> {
  await box(page, name, label).fill(text);
  await box(page, name, label).blur();
}

export function errorAt(page: Page, name: string, label: string): Promise<string> {
  return page.evaluate<string>(`window.asked.error("${name}", "${label}")`);
}

/** Whether the field comes to show this message. */
export function shows(page: Page, name: string, label: string, message: string): Promise<boolean> {
  return until(page, `window.asked.error("${name}", "${label}") === ${JSON.stringify(message)}`);
}

export function focusIn(page: Page, name: string, label: string): Promise<boolean> {
  return page.evaluate<boolean>(`window.asked.focused("${name}", "${label}")`);
}

export function flags(page: Page, name: string): Promise<string[]> {
  return page.evaluate<string[]>(`window.asked.flags("${name}")`);
}

export function textOf(page: Page, selector: string): Promise<string> {
  return page.evaluate<string>(`window.asked.text(${JSON.stringify(selector)})`);
}

/** Whether what the readout of a form says comes to start with `start`. */
export function says(page: Page, name: string, start: string): Promise<boolean> {
  const said = `window.asked.text('[data-test="${name}-said"]')`;
  return until(page, `${said}.startsWith(${JSON.stringify(start)})`);
}

/** The opening tag of the form with this name in the server's markup, and an attribute of it. */
export function servedForm(served: string, name: string): string {
  const tags = served.match(/<form\b(?:[^>"]|"[^"]*")*>/gu) ?? [];
  return tags.find((tag) => tag.includes(`data-test="${name}"`)) ?? "";
}

/** What the server wrote inside the form with this name. */
export function servedInside(served: string, name: string): string {
  const start = served.indexOf(servedForm(served, name));
  return start === -1 ? "" : served.slice(start, served.indexOf("</form>", start));
}

export function attribute(tag: string, name: string): string | undefined {
  return new RegExp(` ${name}="([^"]*)"`, "u").exec(tag)?.[1];
}

/** Whether a dev server wrote the markup. Only one warns of markup that differs as it hydrates. */
export function fromDevServer(served: string): boolean {
  return served.includes("/@fs/") || served.includes("/@vite/");
}

/** What a readout holds, read as JSON. `undefined` where it is none. */
export async function answer(page: Page, selector: string): Promise<unknown> {
  const text = await textOf(page, selector);
  try {
    const read: unknown = JSON.parse(text);
    return read;
  } catch {
    return undefined;
  }
}
