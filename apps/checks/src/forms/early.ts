// What a form is before its script has run, and as it goes live: the markup the server sent,
// the ids after hydration, and text that was typed while no script of the page had loaded.
import type { Browser, Page } from "playwright";
import { textAt } from "../json.ts";
import type { Tally } from "../tally.ts";
import {
  answer,
  attribute,
  box,
  flags,
  formOf,
  fromDevServer,
  open,
  says,
  servedForm,
  servedInside,
  until,
} from "./page.ts";

// Every `form` attribute names a form that is in the page. A radio's is empty by design.
const NAMED = `[...document.querySelectorAll("[form]")]
  .map((element) => element.getAttribute("form"))
  .filter((id) => id !== "" && !(document.getElementById(id) instanceof HTMLFormElement))`;

async function ids(tally: Tally, name: string, browser: Browser): Promise<void> {
  const seen = await open(browser, "/form");
  const { page } = seen;
  const api = servedForm(seen.served, "api");
  const remote = servedForm(seen.served, "remote");
  tally.check(
    `${name}: a form on an API is not ready in the server's markup, and a remote form is`,
    attribute(api, "data-ready") === undefined && attribute(remote, "data-ready") === "",
    { api, remote },
  );
  const inside = servedInside(seen.served, "api");
  const drawn = {
    locked: inside.includes(' readonly=""'),
    readonly: inside.includes(' data-readonly=""'),
    markers: inside.split('data-ui="field.marker"').length - 1,
  };
  tally.check(
    `${name}: its fields are locked in that markup, and drawn as they will be once it is live`,
    drawn.locked && !drawn.readonly && drawn.markers === 2,
    drawn,
  );
  const live = (await formOf(page, "api").getAttribute("id")) ?? "";
  const kept = (await formOf(page, "remote").getAttribute("id")) ?? "";
  tally.check(
    `${name}: after hydration a form on an API has the browser's id, and a remote form the server's`,
    /^ui-form-\d+$/u.test(live) && kept === attribute(remote, "id"),
    { live, kept },
  );
  const lost = await page.evaluate<string[]>(NAMED);
  tally.check(`${name}: every control names a form that is there`, lost.length === 0, lost);
  const ready = await until(page, `window.asked.flags("api").includes("ready")`);
  tally.check(`${name}: a form on an API is ready once it is live`, ready);
  if (fromDevServer(seen.served)) {
    tally.check(
      `${name}: /form hydrates with no warning`,
      seen.problems.length === 0,
      seen.problems.slice(0, 3),
    );
  } else {
    tally.note(`${name}: a build says nothing of markup that differs; ask a dev server`);
  }
  await seen.context.close();
}

function focusName(page: Page): Promise<void> {
  return page.evaluate<undefined>(
    `window.asked.field("order", "Name").querySelector("input").focus()`,
  );
}

async function typedEarly(tally: Tally, name: string, browser: Browser): Promise<void> {
  const held = Promise.withResolvers<void>();
  const seen = await open(browser, "/remote-form", held.promise);
  const { page } = seen;
  await until(page, `window.asked.field("order", "Name") !== undefined`, 300);
  await focusName(page);
  await page.keyboard.type("Early");
  const asleep = !(await page.evaluate<boolean>("window.asked.live()"));
  tally.check(`${name}: text is typed while no script of the page has run`, asleep);
  held.resolve();
  await until(page, "window.asked.live()", 300);
  const dirty = await until(page, `window.asked.flags("order").includes("dirty")`);
  const still = await box(page, "order", "Name").inputValue();
  tally.check(
    `${name}: once the form is live the text is still there, and is an edit to the form`,
    dirty && still === "Early",
    { still, flags: await flags(page, "order") },
  );
  await box(page, "order", "Email").fill("early@example.com");
  await formOf(page, "order").locator('[data-ui="submit-button"]').click();
  await says(page, "order", "{");
  const order = await answer(page, '[data-test="order-said"]');
  tally.check(`${name}: …and is sent with a submit`, textAt(order, "name") === "Early", order);
  tally.check(
    `${name}: nothing is said in the console on the way`,
    seen.problems.length === 0,
    seen.problems.slice(0, 3),
  );
  await seen.context.close();
}

export async function early(tally: Tally, name: string, browser: Browser): Promise<void> {
  await ids(tally, name, browser);
  await typedEarly(tally, name, browser);
}
