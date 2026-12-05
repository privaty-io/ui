// A real screen reader over the playground: VoiceOver on macOS, NVDA on Windows, Orca on
// Linux. The browser is headed and the tests run one at a time, since a machine has one
// screen reader and it follows one focus.
//
// Once on a machine: `pnpm exec guidepup setup`, then `pnpm exec guidepup install`.
// Serve the playground first: `pnpm --filter playground preview --port 4173`.
import { withGuidepup } from "@guidepup/playwright";
import { devices } from "@playwright/test";

const names = { chromium: "Desktop Chrome", firefox: "Desktop Firefox", webkit: "Desktop Safari" };
type Name = keyof typeof names;
const isName = (name: string): name is Name => name in names;
const asked = process.env.SPOKEN_BROWSER ?? "chromium";
const browser: Name = isName(asked) ? asked : "chromium";

export default withGuidepup({
  testDir: ".",
  outputDir: "../../test-results/playwright",
  reportSlowTests: null,
  timeout: 5 * 60 * 1000,
  reporter: "list",
  use: { baseURL: process.env.PLAYGROUND ?? "http://127.0.0.1:4173" },
  projects: [{ name: browser, use: { ...devices[names[browser]] } }],
});
