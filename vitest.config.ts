import { svelte } from "@sveltejs/vite-plugin-svelte";
import tailwindcss from "@tailwindcss/vite";
import { playwright } from "@vitest/browser-playwright";
import { defineConfig } from "vitest/config";

// Every test in the workspace runs from this one config. The file name routes a test:
// `*.svelte.test.ts` runs in real browsers, any other `*.test.ts` runs in Node.
export default defineConfig({
  plugins: [
    tailwindcss(),
    svelte({
      // The packages have no svelte.config.js; everything Svelte needs is set here.
      configFile: false,
      compilerOptions: {
        // Force runes mode for workspace code, except for libraries. Can be removed in svelte 6.
        runes: ({ filename }) =>
          filename.split(/[/\\]/u).includes("node_modules") ? undefined : true,
      },
    }),
  ],
  test: {
    expect: { requireAssertions: true },
    projects: [
      {
        extends: "./vitest.config.ts",
        test: {
          name: "browser",
          browser: {
            enabled: true,
            provider: playwright(),
            // A desktop's width: above the compact breakpoint, where a popup is anchored and
            // not a sheet. A test of the compact behavior narrows the viewport itself.
            viewport: { width: 1000, height: 700 },
            headless: true,
            instances: [{ browser: "chromium" }, { browser: "firefox" }, { browser: "webkit" }],
          },
          include: ["packages/*/src/**/*.svelte.test.ts"],
        },
      },
      {
        extends: "./vitest.config.ts",
        test: {
          name: "node",
          environment: "node",
          // Published as .svelte files, which Node cannot load without the Svelte plugin.
          server: { deps: { inline: ["@lucide/svelte"] } },
          include: ["packages/*/src/**/*.test.ts"],
          exclude: ["**/*.svelte.test.ts"],
        },
      },
    ],
  },
});
