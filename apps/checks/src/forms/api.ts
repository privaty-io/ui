// A form made with `createForm`, on the playground's `/form`: its gate, a refusal, a failure,
// what is sent, the marker policies, and a form whose buttons stand in a dialog's footer.
import type { Browser, Page } from "playwright";
import { inTurn } from "../in-turn.ts";
import type { Tally } from "../tally.ts";
import { box, enter, flags, focusIn, formOf, open, says, shows, textOf, until } from "./page.ts";

const ERROR = '[data-test="api"] [data-ui="form-error"]';

// Whether the text field is locked, whether anything is drawn read-only, and how many markers
// there are.
const LOCKED = `(() => {
  const form = document.querySelector('[data-test="api"]');
  const locked = form.querySelector('[data-ui="text-input.input"]').readOnly;
  const drawn = form.querySelector("[data-readonly]") !== null;
  const markers = form.querySelectorAll('[data-ui="field.marker"]').length;
  return [locked, drawn, markers].join(" ");
})()`;

async function refused(tally: Tally, name: string, page: Page): Promise<void> {
  const save = formOf(page, "api").locator('[data-ui="submit-button"]');
  tally.check(
    `${name}: the submit button is off while nothing was edited`,
    await save.isDisabled(),
  );
  await box(page, "api", "Name").fill("Ada");
  await enter(page, "api", "Email", "x");
  const told = await shows(page, "api", "Email", "Enter an email address.");
  tally.check(`${name}: a field that was left says what its rule holds against it`, told);
  tally.check(`${name}: …and the button stays off`, await save.isDisabled());
  await enter(page, "api", "Email", "taken@example.com");
  await save.click();
  const taken = await shows(page, "api", "Email", "This address is already a member.");
  tally.check(`${name}: what the API refuses of a field shows at the field`, taken);
  tally.check(`${name}: …which has the focus`, await focusIn(page, "api", "Email"));
  tally.check(`${name}: …and the button is still on`, await save.isEnabled());
}

async function saved(tally: Tally, name: string, page: Page): Promise<void> {
  const save = formOf(page, "api").locator('[data-ui="submit-button"]');
  await enter(page, "api", "Email", "ada@example.com");
  await formOf(page, "api")
    .locator('[data-ui="number-input"] input:not([type="hidden"])')
    .fill("3");
  await save.click();
  const busy = await until(
    page,
    `document.querySelector('[data-test="api"]').dataset.submitting === ""`,
  );
  tally.check(`${name}: the form says that it submits`, busy);
  const held = await page.evaluate<string>(LOCKED);
  tally.check(
    `${name}: …and its fields take no edits meanwhile, and look as they did`,
    held === "true false 2",
    held,
  );
  const went = await says(page, "api", 'Saved {"id":42,"team":7,"seats":3}');
  tally.check(
    `${name}: the API got the hidden value and the number as numbers`,
    went,
    await textOf(page, '[data-test="api-said"]'),
  );
  const state = [await box(page, "api", "Name").inputValue(), ...(await flags(page, "api"))];
  tally.check(`${name}: …and the form starts over`, state.join() === ",ready", state);
  const toast = await until(page, `document.body.textContent.includes("Member saved")`);
  tally.check(`${name}: …with what the page does on success`, toast);
}

async function failed(tally: Tally, name: string, page: Page): Promise<void> {
  const save = formOf(page, "api").locator('[data-ui="submit-button"]');
  await enter(page, "api", "Name", "closed");
  await enter(page, "api", "Email", "ada@example.com");
  await save.click();
  const closed = await until(page, `window.asked.text('${ERROR}') === "The list is closed."`);
  tally.check(`${name}: what the API refuses of the form as a whole is the form's to show`, closed);
  await enter(page, "api", "Name", "offline");
  await save.click();
  const general = "Something went wrong. Please try again.";
  const down = await until(page, `window.asked.text('${ERROR}') === "${general}"`);
  tally.check(
    `${name}: a submission that failed shows the general message`,
    down,
    await textOf(page, ERROR),
  );
  tally.check(
    `${name}: …and the page hears why`,
    await says(page, "api", "Failed: Failed to fetch"),
  );
  await formOf(page, "api").locator('[data-ui="reset-button"]').click();
  const clean = await until(page, `document.querySelector('${ERROR}') === null`);
  const left = await box(page, "api", "Name").inputValue();
  tally.check(`${name}: a reset takes the message and the values away`, clean && left === "");
}

// Two of the six fields are required.
const policies: [policy: string, markers: number][] = [
  ["optional", 4],
  ["auto", 2],
  ["none", 0],
  ["required", 2],
];

async function markers(tally: Tally, name: string, page: Page): Promise<void> {
  const policy = page.locator('[data-ui="segmented-control"]').nth(1);
  const count = `document.querySelectorAll('[data-test="api"] [data-ui="field.marker"]').length`;
  const wrong: string[] = [];
  await inTurn(policies, async ([wanted, marked]) => {
    await policy.getByText(wanted, { exact: true }).click();
    if (!(await until(page, `${count} === ${String(marked)}`, 20))) wrong.push(wanted);
  });
  tally.check(`${name}: each marker policy marks the fields it says`, wrong.length === 0, wrong);
}

async function inDialog(tally: Tally, name: string, page: Page): Promise<void> {
  await page.getByRole("button", { name: "New supplier", exact: true }).click();
  const save = page.locator('[role="dialog"] [data-ui="submit-button"]');
  const form = formOf(page, "dialog");
  const outside = (await form.locator('[data-ui="submit-button"]').count()) === 0;
  const named = (await save.getAttribute("form")) === (await form.getAttribute("id"));
  tally.check(
    `${name}: a button in a dialog's footer names the form it stands outside of`,
    outside && named,
  );
  tally.check(`${name}: …and is off while nothing was edited`, await save.isDisabled());
  await box(page, "dialog", "Name").fill("Acme");
  await page.keyboard.press("Enter");
  const went = await says(page, "dialog", "Saved Acme");
  tally.check(`${name}: Enter in a field submits through that button`, went);
  const closed = await until(page, `document.querySelector('[data-test="dialog"]') === null`);
  tally.check(`${name}: …and the page closes the dialog on success`, closed);
}

export async function apiForm(tally: Tally, name: string, browser: Browser): Promise<void> {
  const seen = await open(browser, "/form");
  await refused(tally, name, seen.page);
  await saved(tally, name, seen.page);
  await failed(tally, name, seen.page);
  await markers(tally, name, seen.page);
  await inDialog(tally, name, seen.page);
  tally.check(
    `${name}: /form says nothing in the console on the way`,
    seen.problems.length === 0,
    seen.problems.slice(0, 3),
  );
  await seen.context.close();
}
