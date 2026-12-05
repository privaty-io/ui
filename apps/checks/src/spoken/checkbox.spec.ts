import { mkdirSync, writeFileSync } from "node:fs";
import { screenReaderTest as test } from "@guidepup/playwright";
import { expect } from "@playwright/test";
import { inTurn } from "../in-turn.ts";

// What has the focus, as the page knows it: the tag, the type and the label.
const FOCUSED = `(() => {
  const element = document.activeElement;
  const label = element?.labels?.[0]?.textContent ?? element?.textContent ?? "";
  return [element?.tagName.toLowerCase(), element?.getAttribute("type") ?? "", label.trim().slice(0, 40)].join(" ");
})()`;

interface Said {
  after: string;
  focused: string;
  phrase: string;
}

// What the screen reader says as the keyboard goes through the first controls of the
// checkbox page: a plain box, one with a description, a required one with a link in its
// label, a button, and the box that stands for several others, which is mixed.
test("the checkbox page, by Tab", async ({ page, screenReader }) => {
  await page.goto("/checkbox", { waitUntil: "load" });
  const first = page.locator("main input[type=checkbox]").first();
  await first.waitFor();
  await screenReader.navigateToWebContent();
  await screenReader.clearSpokenPhraseLog();

  const said: Said[] = [];
  const note = async (after: string): Promise<void> => {
    const focused = await page.evaluate<string>(FOCUSED);
    said.push({ after, focused, phrase: await screenReader.lastSpokenPhrase() });
  };

  await first.focus();
  await note("focus");
  await inTurn([1, 2, 3, 4, 5, 6], async (step) => {
    await screenReader.press("Tab");
    await note(`Tab ${String(step)}`);
  });
  await screenReader.press("Space");
  await note("Space");

  const log = await screenReader.spokenPhraseLog();
  const lines = said.map((entry) => `${entry.after} [${entry.focused}]: ${entry.phrase}`);
  mkdirSync("test-results", { recursive: true });
  writeFileSync("test-results/spoken.json", JSON.stringify({ said, log }, null, 2));
  writeFileSync(
    "test-results/spoken.txt",
    `${lines.join("\n")}\nlog: ${log.join(" | ").slice(-1200)}`,
  );
  expect(said.filter((entry) => entry.phrase.trim() !== "")).not.toEqual([]);
});
