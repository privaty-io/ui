import { defineConfig } from "oxlint";

// Which packages a package may not import. Core is the base of the family, forms sits on core,
// tables on core and forms, layouts on core alone, and the query UI on core and the query
// engine. A new package gets a row here and is added to the rows of the packages below it.
const family = {
  ui: ["ui-forms", "ui-tables", "ui-layouts", "ui-query", "query"],
  "ui-forms": ["ui-tables", "ui-layouts", "ui-query", "query"],
  "ui-tables": ["ui-layouts", "ui-query", "query"],
  "ui-layouts": ["ui-forms", "ui-tables", "ui-query", "query"],
  "ui-query": ["ui-forms", "ui-tables", "ui-layouts"],
  // The engine is no part of the family and is to leave for a project of its own.
  query: ["ui", "ui-forms", "ui-tables", "ui-layouts", "ui-query"],
};

interface ImportPattern {
  group: string[];
  message: string;
}

// Reaching into another package's files skips its public entry points.
const byPath: ImportPattern = {
  group: ["**/packages/**", "**/ui/src/**", "**/ui-*/src/**"],
  message: "Import other workspace packages by name (@privaty/…), never by path.",
};

function banned(name: string): ImportPattern {
  return {
    group: [`@privaty/${name}`, `@privaty/${name}/**`],
    message: `This package must not depend on @privaty/${name}. See "Layering" in AGENTS.md.`,
  };
}

function restricted(...patterns: ImportPattern[]): {
  "no-restricted-imports": ["error", { patterns: ImportPattern[] }];
} {
  return { "no-restricted-imports": ["error", { patterns: [byPath, ...patterns] }] };
}

export default defineConfig({
  plugins: ["typescript", "unicorn", "oxc"],
  categories: {
    correctness: "error",
    suspicious: "warn",
    pedantic: "warn",
    perf: "warn",
  },
  rules: {
    // Fires on parameters whose types come from Svelte and the DOM and cannot be made readonly.
    "typescript/prefer-readonly-parameter-types": "off",
    // Fires on the `export {}` that makes an ambient declaration file a module.
    "unicorn/require-module-specifiers": "off",
    ...restricted(),
  },
  overrides: [
    {
      // A test that passes what the types forbid, to see how the code takes it, needs an
      // assertion to do so. So does a fixture that stands in for a generic component.
      files: ["**/*.test.ts", "**/*.fixture.ts"],
      rules: { "typescript/no-unsafe-type-assertion": "off" },
    },
    ...Object.entries(family).map(([name, above]) => ({
      files: [`packages/${name}/**`],
      rules: restricted(...above.map((other) => banned(other))),
    })),
    {
      // A table takes a form made for SvelteKit as a prop. It never imports the entry that
      // makes one, so it stays usable without SvelteKit.
      files: ["packages/ui-tables/**"],
      rules: restricted(...family["ui-tables"].map((other) => banned(other)), {
        group: ["@privaty/ui-forms/sveltekit"],
        message: "Tables import only the main entry of @privaty/ui-forms.",
      }),
    },
    {
      // The query UI checks, in tests and their fixtures only, that what it hands a table still
      // fits a table.
      files: ["packages/ui-query/**/*.test.ts", "packages/ui-query/**/*.fixture.*"],
      rules: restricted(banned("ui-forms"), banned("ui-layouts")),
    },
  ],
  options: {
    typeAware: true,
    typeCheck: true,
  },
  env: {
    builtin: true,
  },
  // `apps/checks/consumer` is an application that is installed outside the workspace, where
  // `packed.ts` type-checks and builds it. Its `$app` types are not found from here.
  ignorePatterns: ["**/dist/**", "**/.svelte-kit/**", "**/build/**", "apps/checks/consumer/**"],
});
