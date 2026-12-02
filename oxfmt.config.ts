import { defineConfig } from "oxfmt";

export default defineConfig({
  svelte: true,
  ignorePatterns: [
    "**/node_modules/**",
    "**/.svelte-kit/**",
    "**/build/**",
    "**/dist/**",
    "**/.turbo/**",
    "pnpm-lock.yaml",
  ],
});
