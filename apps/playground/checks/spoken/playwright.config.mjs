// A real screen reader over the playground: VoiceOver on macOS, NVDA on Windows, Orca on
// Linux. The browser is headed and the tests run one at a time, since a machine has one
// screen reader and it follows one focus.
import { withGuidepup } from "@guidepup/playwright";
import { devices } from "@playwright/test";

const browser = process.env.SPOKEN_BROWSER ?? "chromium";
const device = { chromium: "Desktop Chrome", firefox: "Desktop Firefox", webkit: "Desktop Safari" };

export default withGuidepup({
  testDir: ".",
  outputDir: "test-results/playwright",
  reportSlowTests: null,
  timeout: 5 * 60 * 1000,
  reporter: "list",
  use: { baseURL: process.env.PLAYGROUND ?? "http://127.0.0.1:4173" },
  projects: [{ name: browser, use: { ...devices[device[browser]] } }],
});
