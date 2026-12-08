import adapter from "@sveltejs/adapter-node";
import { sveltekit } from "@sveltejs/kit/vite";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";

// `PLAYGROUND_CSP=strict` builds the playground under a content security policy with no inline
// script and no inline style element, to check the library against one. `strictest` refuses
// style attributes as well, which a server's markup for a custom property is.
const policy = process.env.PLAYGROUND_CSP ?? "";
const csp = {
  mode: "nonce" as const,
  directives: {
    "default-src": ["self" as const],
    "script-src": ["self" as const],
    "style-src": ["self" as const],
    "style-src-attr": [policy === "strictest" ? ("none" as const) : ("unsafe-inline" as const)],
    "img-src": ["self" as const, "data:" as const],
    "font-src": ["self" as const, "data:" as const],
    "object-src": ["none" as const],
    "base-uri": ["self" as const],
  },
};

export default defineConfig({
  define: { PLAYGROUND_CSP: JSON.stringify(policy) },
  // The engine has no Svelte in it, so nothing tells Vite to compile it for the server, and
  // inside the workspace its entry is TypeScript that Node cannot load alone. The published
  // package is JavaScript and needs no such line.
  ssr: { noExternal: ["@privaty/query"] },
  plugins: [
    tailwindcss(),
    sveltekit({
      compilerOptions: {
        // Force runes mode for the project, except for libraries. Can be removed in svelte 6.
        runes: ({ filename }) =>
          filename.split(/[/\\]/u).includes("node_modules") ? undefined : true,
      },
      adapter: adapter(),
      csp: policy === "" ? undefined : csp,
      // The forms package is tried against a real remote form.
      experimental: { remoteFunctions: true },
    }),
  ],
});
