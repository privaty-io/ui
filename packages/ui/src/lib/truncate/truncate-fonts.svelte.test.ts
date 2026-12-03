import { afterEach, describe, expect, it } from "vitest";
import { cleanup } from "vitest-browser-svelte";
import { pointerAway, wait } from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import { truncatePage } from "./truncate.fixture.js";

afterEach(async () => {
  cleanup();
  await pointerAway();
});

function litter(): void {
  const junk: object[] = [];
  for (let index = 0; index < 200_000; index += 1) junk.push({ index, text: String(index) });
  expect(junk).toHaveLength(200_000);
}

// Enough garbage for the browser to collect it: no test can ask for a collection by name.
async function collectGarbage(rounds = 20): Promise<void> {
  litter();
  await wait(5);
  if (rounds > 1) await collectGarbage(rounds - 1);
}

describe("Truncate, long after it mounted", () => {
  // WebKit collects a font set that nothing refers to, and the listeners on it with it. The
  // test must not name `document.fonts` before the collection: that would hold it.
  it("still measures for a font once the browser has collected its garbage", async () => {
    const page = await truncatePage();
    // Past the first measurement of its size, which would see the change as well.
    await wait(60);
    page.get("box").style.letterSpacing = "-0.5em";
    await collectGarbage();
    expect(page.clipped()).toBe(true);
    document.fonts.dispatchEvent(new Event("loadingdone"));
    await expect.poll(page.clipped).toBe(false);
  });
});
