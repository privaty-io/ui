import { expect } from "vitest";
import {
  asSent,
  made,
  pathsOf,
  type Backend,
  type Hearing,
  type Made,
  type Sheet,
  type Wired,
} from "./sheet.fixture.js";
import { wiredPage, type Staged } from "./wired.fixture.js";

// What every wired control goes through, in one page: its value comes in, the user's edit goes
// out and is committed, the field leaves the page and returns, an attempt is refused, a script
// sets a value, and a submission is sent and resets the form.

interface Walk extends Made {
  wired: Wired;
  page: Staged;
  /** The field that shows the message: the last of the control's paths. */
  path: keyof Sheet;
  /** What the callbacks the page asked for heard, with what the form held by then. */
  log: string[];
}

async function start(backend: Backend, wired: Wired, outside: boolean): Promise<Walk> {
  const stage = made(backend, wired);
  const { form } = stage;
  const path = pathsOf(wired).at(-1) ?? "text";
  const log: string[] = [];
  const now = (): string =>
    JSON.stringify(Object.fromEntries(pathsOf(wired).map((at) => [at, form.value(at)])));
  const heard: Hearing = {
    onvaluechange: () => {
      log.push(`change ${now()}`);
    },
    onvaluecommit: () => {
      log.push(`commit ${form.touched(path)}`);
    },
  };
  const page = await wiredPage({ form, wired, heard, outside });
  return { ...stage, wired, page, path, log };
}

// The form's own data holds the value under the backend's name, wherever the control stands.
async function comesIn({ page, wired, form, path, log }: Walk): Promise<void> {
  await expect.poll(() => page.held()).toEqual(asSent(wired.start));
  await expect.poll(() => page.readonly()).toBe(false);
  expect(page.error()).toBe("");
  // Passing through the field reports nothing and opens no gate.
  page.target(path)?.focus();
  expect(page.control().contains(document.activeElement)).toBe(true);
  page.save.focus();
  expect([form.touched(path), form.dirty, log]).toEqual([false, false, []]);
}

async function goesOut({ page, wired, form, path, log }: Walk): Promise<void> {
  await wired.edit(page.control());
  await expect.poll(() => page.values()).toEqual(wired.next);
  // The commit opened the gate, and the rules had judged what the control holds by then.
  await expect.poll(() => page.error()).toBe(`${path} is refused`);
  expect([form.touched(path), form.dirty]).toEqual([true, true]);
  expect(log).toContain(`change ${JSON.stringify(wired.next)}`);
  expect(log.at(-1)).toBe("commit true");
  await expect.poll(() => page.held()).toEqual(asSent(wired.next));
}

async function leavesAndReturns({ page, wired, form, path }: Walk): Promise<void> {
  await page.show(false);
  expect([form.touched(path), form.dirty, form.errors(path)]).toEqual([false, false, []]);
  await page.show(true);
  await expect.poll(() => page.held()).toEqual(asSent(wired.next));
  expect(page.error()).toBe("");
}

async function isRefused({ page, path, sent }: Walk): Promise<void> {
  await page.press();
  await expect.poll(() => page.error()).toBe(`${path} is refused`);
  await expect.poll(() => page.control().contains(document.activeElement)).toBe(true);
  expect(sent).toEqual([]);
}

async function isSent({ page, wired, form, sent, release, log }: Walk): Promise<Partial<Sheet>> {
  const heard = log.length;
  form.setValues(wired.third);
  await expect.poll(() => page.held()).toEqual(asSent(wired.third));
  await expect.poll(() => page.error()).toBe("");
  await page.press();
  await expect.poll(() => page.readonly()).toBe(true);
  // For the moment only: it is not drawn read-only.
  expect(page.drawnReadonly()).toBe(false);
  const [first = {}] = sent;
  release();
  // A submission that went through resets the form.
  await expect.poll(() => page.held()).toEqual(asSent(wired.start));
  expect([page.values(), page.readonly(), form.dirty]).toEqual([wired.start, false, false]);
  // Neither the script's value nor the reset was reported by the control.
  expect([log.length, sent.length]).toEqual([heard, 1]);
  return Object.fromEntries(pathsOf(wired).map((at) => [at, first[at]]));
}

/** Takes a control through all of it, and gives what was sent for its paths. */
export async function journey(
  backend: Backend,
  wired: Wired,
  outside = false,
): Promise<Partial<Sheet>> {
  const walk = await start(backend, wired, outside);
  await comesIn(walk);
  await goesOut(walk);
  await leavesAndReturns(walk);
  await isRefused(walk);
  return isSent(walk);
}
