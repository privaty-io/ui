import { mkdirSync, writeFileSync } from "node:fs";
import { screenReaderTest as test } from "@guidepup/playwright";
import { expect } from "@playwright/test";
import { inTurn } from "../in-turn.ts";
import { misheard, type Said, transcript, walk } from "./journey.ts";
import { journeys } from "./journeys.ts";

// Every journey under the screen reader of this machine, in one session of it. What was
// said is written down for each. A journey that could not be gone through, or on which
// something was not heard as it has to be, fails the test at the end, after the others have
// had their turn.
test("the journeys", async ({ page, screenReader }) => {
  test.setTimeout(30 * 60 * 1000);
  mkdirSync("test-results/spoken", { recursive: true });
  const all: Record<string, Said[]> = {};
  const texts: string[] = [];
  const failed: string[] = [];
  await inTurn(journeys, async (journey) => {
    try {
      const said = await walk(page, screenReader, journey);
      all[journey.name] = said;
      texts.push(transcript(journey, said));
      failed.push(...misheard(journey, said));
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      failed.push(`${journey.name}: ${message.split("\n").at(0) ?? ""}`);
      texts.push(`${journey.name} (${journey.path})\n  could not be gone through: ${message}`);
    }
    writeFileSync(`test-results/spoken/${journey.name}.txt`, `${texts.at(-1) ?? ""}\n`);
    writeFileSync("test-results/journeys.txt", `${texts.join("\n\n")}\n`);
    writeFileSync("test-results/journeys.json", JSON.stringify(all, null, 2));
  });
  writeFileSync("test-results/misheard.txt", `${failed.join("\n")}\n`);
  expect(failed).toEqual([]);
});
