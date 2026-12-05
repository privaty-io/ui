import { mkdirSync, writeFileSync } from "node:fs";
import { screenReaderTest as test } from "@guidepup/playwright";
import { expect } from "@playwright/test";
import { inTurn, pause } from "../in-turn.ts";

// What has the focus, as the page knows it: the tag, the type and the label.
const FOCUSED = `(() => {
  const element = document.activeElement;
  const label = element?.labels?.[0]?.textContent ?? element?.textContent ?? "";
  return [element?.tagName.toLowerCase(), element?.getAttribute("type") ?? "", label.trim().slice(0, 40)].join(" ");
})()`;

// Everything that took the focus since it was last asked for. A key that a screen reader
// passes on twice shows here, and not in what has the focus at the end.
const TRAIL = `
  window.trail = [];
  document.addEventListener("focusin", (event) => {
    const element = event.target;
    const label = element.labels?.[0]?.textContent ?? element.textContent ?? "";
    window.trail.push(element.tagName.toLowerCase() + " " + label.trim().slice(0, 24));
  });`;
const TAKEN = "window.trail.splice(0)";

interface Said {
  after: string;
  focused: string;
  phrase: string;
  trail: string[];
}

// Orca says the key first ("tab") and what took the focus a moment later. Waits, for two
// seconds at most, until more than a word was said.
async function settled(last: () => Promise<string>, tries = 8): Promise<string> {
  const phrase = await last();
  if (tries === 0 || phrase.trim().includes(" ")) return phrase;
  await pause(250);
  return settled(last, tries - 1);
}

// What was said when the control with this label took the focus.
function heard(said: readonly Said[], label: string): string {
  return said.find((entry) => entry.focused.includes(label))?.phrase ?? "(never focused)";
}

// NVDA says "check box" and "half checked", VoiceOver "checkbox" and "mixed", Orca "check box"
// and "partially checked".
function expectCheckboxes(said: readonly Said[]): void {
  const described = heard(said, "Send me product updates");
  expect(described).toMatch(/check ?box/iu);
  expect(described).toContain("About one email a month");
  expect(heard(said, "I accept the terms")).toMatch(/required/iu);
  expect(heard(said, "I accept the terms")).toMatch(/not checked|unchecked/iu);
  expect(heard(said, "All documents")).toMatch(/mixed|half checked|partially checked/iu);
}

// What the screen reader says as the keyboard goes through the first controls of the
// checkbox page: a plain box, one with a description, a required one with a link in its
// label, a button, and the box that stands for several others, which is mixed.
test("the checkbox page, by Tab", async ({ page, screenReader }) => {
  await page.addInitScript({ content: TRAIL });
  await page.goto("/checkbox", { waitUntil: "load" });
  const first = page.locator("main input[type=checkbox]").first();
  await first.waitFor();
  await screenReader.navigateToWebContent();
  await screenReader.clearSpokenPhraseLog();

  const said: Said[] = [];
  const note = async (after: string): Promise<void> => {
    const focused = await page.evaluate<string>(FOCUSED);
    const trail = await page.evaluate<string[]>(TAKEN);
    const phrase = await settled(() => screenReader.lastSpokenPhrase());
    said.push({ after, focused, phrase, trail });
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
  const lines = said.map(
    (entry) =>
      `${entry.after} [${entry.focused}] (${String(entry.trail.length)} focused): ${entry.phrase}`,
  );
  mkdirSync("test-results", { recursive: true });
  writeFileSync("test-results/spoken.json", JSON.stringify({ said, log }, null, 2));
  writeFileSync(
    "test-results/spoken.txt",
    `${lines.join("\n")}\nlog: ${log.join(" | ").slice(-1200)}`,
  );
  expectCheckboxes(said);
});
