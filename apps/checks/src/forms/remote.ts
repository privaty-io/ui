// A form made with `remoteForm`, on the playground's `/remote-form`: SvelteKit's own remote
// form behind the controller. What the server receives under each name, where its issues show,
// its query and its redirect, and two keyed instances side by side.
import type { Browser, Page } from "playwright";
import { at, numberAt, textAt } from "../json.ts";
import type { Tally } from "../tally.ts";
import {
  answer,
  attribute,
  box,
  enter,
  errorAt,
  flags,
  focusIn,
  formOf,
  open,
  says,
  servedForm,
  shows,
  textOf,
  until,
  type Seen,
} from "./page.ts";

const ERROR = '[data-test="order"] [data-ui="form-error"]';
const SAID = '[data-test="order-said"]';
const COUNT = '[data-test="saved-count"]';

function save(page: Page, form = "order"): Promise<void> {
  return formOf(page, form).locator('[data-ui="submit-button"]').click();
}

async function fill(page: Page): Promise<void> {
  const order = formOf(page, "order");
  await box(page, "order", "Name").fill("Ada");
  await box(page, "order", "Email").fill("ada@example.com");
  await order.getByRole("spinbutton", { name: "Seats", exact: true }).fill("3");
  await order.locator('[data-ui="select"] [role="combobox"]').click();
  await page.getByRole("option", { name: "Pro", exact: true }).click();
  await order.locator('[data-ui="date-input"] [data-segment="month"]').click();
  await page.keyboard.type("03042026");
  await order.locator('[data-ui="multi-select"] [role="combobox"]').click();
  await page.getByRole("option", { name: "Four", exact: true }).click();
  await page.getByRole("option", { name: "Twelve", exact: true }).click();
  await page.keyboard.press("Escape");
  await box(page, "order", "Sku").fill("A-1");
  await order.getByRole("checkbox", { name: "News", exact: true }).check();
}

// What the server answered that it received, by the kind of control that sent it.
function received(order: unknown): [what: string, ok: boolean][] {
  return [
    ["a hidden value, as a number", numberAt(order, "team") === 7],
    ["text", textAt(order, "name") === "Ada" && textAt(order, "email") === "ada@example.com"],
    ["a number", numberAt(order, "seats") === 3],
    ["a choice", textAt(order, "plan") === "pro"],
    ["a date", textAt(order, "from") === "2026-03-04"],
    ["a list of numbers", JSON.stringify(at(order, "ids")) === "[4,12]"],
    ["an entry of a list", JSON.stringify(at(order, "lines")) === '[{"sku":"A-1"}]'],
    ["a checkbox", at(order, "news") === true],
  ];
}

async function sent(tally: Tally, name: string, seen: Seen): Promise<void> {
  const { page } = seen;
  await until(page, `window.asked.text('${COUNT}') !== "…"`);
  const before = Number(await textOf(page, COUNT));
  await fill(page);
  const queries = seen.calls.filter((call) => call === "query").length;
  await save(page);
  await says(page, "order", "{");
  const order = await answer(page, SAID);
  received(order).forEach(([what, ok]) => {
    tally.check(`${name}: the server receives ${what} under the control's name`, ok, order);
  });
  const counted = await until(page, `window.asked.text('${COUNT}') === "${String(before + 1)}"`);
  tally.check(`${name}: the query the handler refreshed shows its new answer`, counted, {
    before,
    now: await textOf(page, COUNT),
  });
  const again = seen.calls.filter((call) => call === "query").length - queries;
  tally.check(`${name}: …which came with the form's answer, on no request of its own`, again === 0);
  const emptied = await until(page, `window.asked.flags("order").join() === "ready"`);
  tally.check(`${name}: after a success the form starts over`, emptied);
}

async function refusals(tally: Tally, name: string, page: Page): Promise<void> {
  await box(page, "order", "Name").fill("Ada");
  await enter(page, "order", "Email", "taken@example.com");
  await save(page);
  const taken = await shows(page, "order", "Email", "Taken");
  tally.check(`${name}: an issue the handler raises at a field shows at that field`, taken);
  tally.check(`${name}: …which has the focus`, await focusIn(page, "order", "Email"));
  await enter(page, "order", "Email", "ada@example.com");
  await enter(page, "order", "Sku", "none");
  await save(page);
  const article = await shows(page, "order", "Sku", "No such article");
  tally.check(`${name}: an issue at an entry of a list shows at that entry's control`, article);
  await enter(page, "order", "Sku", "A-1");
  await enter(page, "order", "Name", "closed");
  await save(page);
  const closed = await until(page, `window.asked.text('${ERROR}') === "The list is closed"`);
  tally.check(
    `${name}: an issue of the form as a whole shows in FormError`,
    closed,
    await textOf(page, ERROR),
  );
}

/** The same once more: what the server refused is no longer shown once the form is sent again. */
async function resent(tally: Tally, name: string, page: Page): Promise<void> {
  const held = Promise.withResolvers<void>();
  await page.route("**/*", async (route) => {
    if (route.request().method() === "POST") await held.promise;
    await route.continue();
  });
  await save(page);
  const gone = await until(page, `window.asked.text('${ERROR}') === ""`, 30);
  const sending = (await flags(page, "order")).includes("submitting");
  held.resolve();
  const back = await until(page, `window.asked.text('${ERROR}') === "The list is closed"`);
  await page.unroute("**/*");
  tally.check(
    `${name}: what the server refused is not shown while the next submission is on its way`,
    gone && sending,
    { gone, sending },
  );
  tally.check(`${name}: …and is shown again when the server refuses again`, back);
}

async function redirected(tally: Tally, name: string, page: Page): Promise<void> {
  await enter(page, "order", "Name", "elsewhere");
  await save(page);
  const there = await until(page, `location.search === "?came=back"`);
  const told = await until(page, `document.querySelector('[data-test="came-back"]') !== null`);
  tally.check(`${name}: a redirect of the handler is followed`, there && told);
}

/** With rules in the browser: an edit is judged without a request. */
async function ruled(tally: Tally, name: string, browser: Browser): Promise<void> {
  const seen = await open(browser, "/remote-form");
  const { page } = seen;
  await enter(page, "order", "Email", "x");
  const told = await shows(page, "order", "Email", "email is no address");
  const posts = seen.calls.filter((call) => call !== "query");
  tally.check(
    `${name}: the browser's rules judge an edit with no request`,
    told && posts.length === 0,
    {
      told,
      posts,
    },
  );
  await sent(tally, name, seen);
  await refusals(tally, name, page);
  await resent(tally, name, page);
  await redirected(tally, name, page);
  tally.check(
    `${name}: /remote-form says nothing in the console on the way`,
    seen.problems.length === 0,
    seen.problems.slice(0, 3),
  );
  await seen.context.close();
}

/** Without them: the server is asked, and its own schema answers. */
async function asked(tally: Tally, name: string, browser: Browser): Promise<void> {
  const seen = await open(browser, "/remote-form?schema=0");
  const { page } = seen;
  await enter(page, "order", "Name", "A");
  const short = await shows(page, "order", "Name", "name is too short");
  const tried = (await flags(page, "order")).includes("attempted");
  tally.check(
    `${name}: an issue of the server's schema shows at its field, asked for by an edit`,
    short && seen.calls.includes("post") && !tried,
    { calls: seen.calls, tried },
  );
  await enter(page, "order", "Name", "Ada");
  const gone = await until(page, `window.asked.error("order", "Name") === ""`);
  tally.check(`${name}: …and leaves when the server finds the edit good`, gone);
  await seen.context.close();
}

const ROWS = ["Label of row 1", "Label of row row 7/a"];

async function rows(tally: Tally, name: string, browser: Browser): Promise<void> {
  const seen = await open(browser, "/remote-form");
  const { page } = seen;
  const served = ["row-0", "row-1"].map((row) => attribute(servedForm(seen.served, row), "id"));
  const live = [
    await formOf(page, "row-0").getAttribute("id"),
    await formOf(page, "row-1").getAttribute("id"),
  ];
  tally.check(
    `${name}: two keyed instances have ids of their own, the same from the server and in the browser`,
    served[0] !== served[1] && served[0] !== undefined && served.join() === live.join(),
    { served, live },
  );
  await box(page, "row-0", ROWS[0] ?? "").fill("bad");
  await save(page, "row-0");
  const bad = await shows(page, "row-0", ROWS[0] ?? "", "Bad label");
  const other = await errorAt(page, "row-1", ROWS[1] ?? "");
  tally.check(`${name}: an issue of one instance is not the other's`, bad && other === "", other);
  await box(page, "row-1", ROWS[1] ?? "").fill("fine");
  await save(page, "row-1");
  const went = await until(page, `window.asked.text('[data-test="row-1-said"]') === "Saved fine"`);
  const first = await textOf(page, '[data-test="row-0-said"]');
  const kept = await errorAt(page, "row-0", ROWS[0] ?? "");
  tally.check(
    `${name}: one instance submits and the other keeps its issue`,
    went && first === "Nothing sent yet" && kept === "Bad label",
    { went, first, kept },
  );
  await seen.context.close();
}

export async function remoteForms(tally: Tally, name: string, browser: Browser): Promise<void> {
  await ruled(tally, name, browser);
  await asked(tally, name, browser);
  await rows(tally, name, browser);
}
