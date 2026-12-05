import { mkdirSync, writeFileSync } from "node:fs";
import { screenReaderTest as test } from "@guidepup/playwright";
import { expect } from "@playwright/test";

// What the screen reader says as the keyboard goes through the first controls of the
// checkbox page: a plain box, one with a description, a required one with a link in its
// label, a button, and the box that stands for several others, which is mixed.
test("the checkbox page, by Tab", async ({ page, screenReader }) => {
  await page.goto("/checkbox", { waitUntil: "load" });
  const first = page.locator("main input[type=checkbox]").first();
  await first.waitFor();
  await screenReader.navigateToWebContent();
  await screenReader.clearSpokenPhraseLog();

  const said = [];
  const note = async (after) => {
    const focused = await page.evaluate(() => {
      const element = document.activeElement;
      return `${element?.tagName.toLowerCase()} ${element?.getAttribute("type") ?? ""} "${(element?.labels?.[0]?.textContent ?? element?.textContent ?? "").trim().slice(0, 40)}"`;
    });
    said.push({ after, focused, phrase: await screenReader.lastSpokenPhrase() });
  };

  await first.focus();
  await note("focus");
  for (let step = 1; step <= 6; step += 1) {
    await screenReader.press("Tab");
    await note(`Tab ${step}`);
  }
  await screenReader.press("Space");
  await note("Space");

  const log = await screenReader.spokenPhraseLog();
  mkdirSync("test-results", { recursive: true });
  writeFileSync("test-results/spoken.json", JSON.stringify({ said, log }, null, 2));
  writeFileSync(
    "test-results/spoken.txt",
    `${said.map((entry) => `${entry.after} [${entry.focused}]: ${entry.phrase}`).join("\n")}\nlog: ${log.join(" | ").slice(-1200)}`,
  );
  expect(said.filter((entry) => entry.phrase.trim() !== "")).not.toEqual([]);
});
