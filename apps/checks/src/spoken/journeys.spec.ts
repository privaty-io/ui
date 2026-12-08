import { mkdirSync, writeFileSync } from "node:fs";
import { screenReaderTest as test } from "@guidepup/playwright";
import { expect, type Page } from "@playwright/test";
import { inTurn } from "../in-turn.ts";
import {
  type Journey,
  misheard,
  passable,
  type Reader,
  type Said,
  transcript,
  walk,
} from "./journey.ts";
import { journeys } from "./journeys.ts";

interface Go {
  said: Said[];
  text: string;
  wrong: string[];
}

async function go(page: Page, reader: Reader, journey: Journey): Promise<Go> {
  try {
    const said = await walk(page, reader, journey);
    return { said, text: transcript(journey, said), wrong: misheard(journey, said) };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return {
      said: [],
      text: `${journey.name} (${journey.path})\n  could not be gone through: ${message}`,
      wrong: [`${journey.name}: ${message.split("\n").at(0) ?? ""}`],
    };
  }
}

// What listens to a screen reader can still miss a phrase: VoiceOver is asked for its last
// phrase over AppleScript, which a machine under load answers late. A journey on which
// something was not heard is gone through once more, and fails when the second go hears no
// more than the first. Both are written down.
async function twice(page: Page, reader: Reader, journey: Journey): Promise<Go & { once: Go }> {
  const once = await go(page, reader, journey);
  if (once.wrong.length === 0) return { ...once, once };
  const again = await go(page, reader, journey);
  return { ...again, text: `${again.text}\n  the first go:\n${once.text}`, once };
}

// A journey that is being written is gone through alone: `JOURNEYS` names the ones to take,
// with a space between, and the workflow hands it over from a run that was started by hand.
const named = (process.env.JOURNEYS ?? "").split(/[\s,]+/u).filter((name) => name !== "");
const chosen = passable(journeys, process.platform).filter(
  ({ name }) => named.length === 0 || named.includes(name),
);

// Everything that is said after a key, until the reader has fallen silent. Left to itself
// the tooling keeps the first phrase alone: of an arrival that NVDA says in parts, the
// landmark first and the control after it, that is "main landmark" and no more, and of
// VoiceOver it is one look at the last phrase, which is still the one before now and then.
test.use({ screenReaderStartOptions: { capture: true } });

// Every journey under the screen reader of this machine, in one session of it. What was
// said is written down for each. A journey that could not be gone through, or on which
// something was not heard as it has to be, fails the test at the end, after the others have
// had their turn.
test("the journeys", async ({ page, screenReader }) => {
  // VoiceOver takes half an hour over them: it is listened to until it has said its hints.
  test.setTimeout(70 * 60 * 1000);
  mkdirSync("test-results/spoken", { recursive: true });
  const all: Record<string, Said[]> = {};
  const texts: string[] = [];
  const failed: string[] = [];
  const retried: string[] = [];
  expect(chosen.length, `no journey is named ${named.join(", ")}`).toBeGreaterThan(0);
  await inTurn(chosen, async (journey) => {
    const last = await twice(page, screenReader, journey);
    all[journey.name] = last.said;
    texts.push(last.text);
    failed.push(...last.wrong);
    if (last.wrong.length === 0) retried.push(...last.once.wrong);
    writeFileSync(`test-results/spoken/${journey.name}.txt`, `${last.text}\n`);
    writeFileSync("test-results/journeys.txt", `${texts.join("\n\n")}\n`);
    writeFileSync("test-results/journeys.json", JSON.stringify(all, null, 2));
  });
  writeFileSync("test-results/misheard.txt", `${failed.join("\n")}\n`);
  writeFileSync("test-results/heard-at-the-second-go.txt", `${retried.join("\n")}\n`);
  expect(failed).toEqual([]);
});
