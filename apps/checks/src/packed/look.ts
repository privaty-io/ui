// What the application shows of the packages it installed: the server's markup as it stands,
// and the page in a browser.
import type { Browser, Page } from "playwright";
import type { Tally } from "../tally.ts";

const names = ["Nordlys Papir", "Bakkely Mejeri", "Fjordens Kaffe"];

// Firefox says this of every anchored layer that follows a scroll.
const noise = /scroll-linked positioning effect/u;

// A size that comes from a token is compared with the token, measured where the button stands.
const SIZES = `(() => {
  const button = [...document.querySelectorAll("button")].find(
    (found) => found.textContent.trim() === "Add a member",
  );
  const probe = document.createElement("div");
  probe.style.height = "var(--ui-control-height)";
  button.parentElement.append(probe);
  const token = getComputedStyle(probe).height;
  probe.remove();
  return { height: getComputedStyle(button).height, token };
})()`;

const ROWS = `document.querySelectorAll('[data-ui="table.cell"][data-column="customer"]').length`;

function late(): void {}

function shown(markup: string): string[] {
  return names.filter((name) => markup.includes(name));
}

/** The server alone: the engine validates and filters in Node, from the published files. */
export async function served(tally: Tally, base: string): Promise<void> {
  const whole = await fetch(base).then((response) => response.text());
  tally.check("the server renders every row", shown(whole).length === 3, shown(whole));
  tally.check("the server's markup holds the library's parts", whole.includes('data-ui="table'));
  tally.check("the engine counted on the server", whole.includes("1 unpaid"));
  const paid = encodeURIComponent(JSON.stringify({ where: { paid: { eq: true } } }));
  const some = await fetch(`${base}/?q=${paid}`).then((response) => response.text());
  tally.check(
    "a view in the address filters on the server",
    shown(some).join() === "Bakkely Mejeri,Fjordens Kaffe",
    shown(some),
  );
  const none = await fetch(`${base}/?q=%7Bnope`);
  tally.check("a view that is no view is answered all the same", none.ok, none.status);
}

function listen(page: Page): string[] {
  const problems: string[] = [];
  page.on("console", (message) => {
    const kind = message.type();
    if ((kind === "error" || kind === "warning") && !noise.test(message.text())) {
      problems.push(message.text());
    }
  });
  page.on("pageerror", (error) => problems.push(`page error: ${error.message}`));
  return problems;
}

async function saves(page: Page): Promise<boolean> {
  await page.getByRole("button", { name: "Add a member", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "A member" });
  await dialog.getByRole("textbox", { name: "Name" }).fill("Odile");
  await dialog.getByRole("button", { name: "Save", exact: true }).click();
  const toast = page.getByText("Saved Odile").first();
  const said = await toast.waitFor({ timeout: 5000 }).then(
    () => true,
    () => false,
  );
  await page.keyboard.press("Escape");
  return said;
}

async function filters(page: Page): Promise<number> {
  await page.getByRole("searchbox").first().fill("Nordlys");
  // A wait that runs out is no error here: the count that follows says what was found.
  await page.waitForURL(/q=/u, { timeout: 5000 }).catch(late);
  await page.waitForFunction(`${ROWS} === 1`, null, { timeout: 5000 }).catch(late);
  return page.evaluate<number>(ROWS);
}

/** A browser: the styles reach the page, a form saves, and the filter bar asks the server. */
export async function looked(
  tally: Tally,
  name: string,
  browser: Browser,
  base: string,
): Promise<void> {
  const page = await browser.newPage({ viewport: { width: 1100, height: 900 } });
  const problems = listen(page);
  await page.goto(base, { waitUntil: "networkidle" });
  const sizes = await page.evaluate<{ height: string; token: string }>(SIZES);
  tally.check(
    `${name}: a button is as high as the control token`,
    sizes.token.endsWith("px") && sizes.token !== "0px" && sizes.height === sizes.token,
    sizes,
  );
  tally.check(`${name}: a form in a dialog saves and says so`, await saves(page));
  const rows = await filters(page);
  tally.check(`${name}: the search of the filter bar leaves one row`, rows === 1, rows);
  tally.check(`${name}: the view is in the address`, page.url().includes("q="), page.url());
  tally.check(`${name}: the console is clean`, problems.length === 0, problems);
  await page.close();
}
