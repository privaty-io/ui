# Privaty UI

A family of component libraries for Svelte 5 and Tailwind CSS v4: a core
with the look, the theme and every general-purpose component, and packages
beside it for forms, tables, page layouts and filtering a list.

| Package                                      | What it is                                                                                            |
| -------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| [`@privaty/ui`](packages/ui)                 | Core: tokens and theming, form controls, date and time pickers, menus, dialogs, sheets, toasts, tiles |
| [`@privaty/ui-forms`](packages/ui-forms)     | Form state, validation and submission, on an API of your own or on SvelteKit remote functions         |
| [`@privaty/ui-tables`](packages/ui-tables)   | Data tables: columns, sorting, paging, rows that open, rows edited in place                           |
| [`@privaty/ui-layouts`](packages/ui-layouts) | Page shells: frame, header and footer, navigation, page scaffolds                                     |
| [`@privaty/ui-query`](packages/ui-query)     | The query state of a list, its filter bar, and its bindings to a table and the address bar            |
| [`@privaty/query`](packages/query)           | The query engine: definitions, the wire format, validation and converters. No user interface          |

Version 1 is a rewrite, written from specifications. It is in alpha:
tier 1.0 of every package is built, and all packages share one version.

## Getting started

```bash
pnpm add @privaty/ui@next
```

```css
/* app.css */
@import "tailwindcss";
@import "@privaty/ui/theme.css";
```

```svelte
<script lang="ts">
  import { Button, TextInput } from "@privaty/ui";

  let name = $state("");
</script>

<TextInput label="Name" bind:value={name} />
<Button variant="primary" disabled={name === ""}>Save</Button>
```

Each package's README has its setup and its examples.

## What it is built for

- **Props first.** One component per control, configured by props and
  bindings, with snippets where a page draws something itself.
- **Its own popups everywhere.** No select popup, date picker or
  validation bubble of a browser's, on any device. On a small screen a
  popup is a bottom sheet.
- **A look a project can change without forking.** Every visual value is a
  CSS variable, every component's classes are a recipe a project overrides,
  and a theme or a density is an attribute on any element.
- **An API that is the judge.** The forms and the query packages are built
  for a browser that calls an API of the project's own, in any language,
  and for a pure SvelteKit application alike.
- **Keyboard, screen reader and finger.** Every component is used with the
  keyboard alone and names itself to assistive technology. The tests run in
  Chromium, Firefox and WebKit, and the built playground is checked in
  Safari in the iOS Simulator and under VoiceOver and NVDA.

## How the packages depend on each other

```
@privaty/ui            imports no other package of the family
@privaty/ui-forms      core
@privaty/ui-tables     core, forms
@privaty/ui-layouts    core
@privaty/ui-query      core, the query engine
@privaty/query         nothing of the family
```

The lint enforces it. A table knows nothing about queries, and the engine
nothing about user interface.

## The repository

| Path                                 | Holds                                                                                    |
| ------------------------------------ | ---------------------------------------------------------------------------------------- |
| [`packages/`](packages)              | The six packages                                                                         |
| [`apps/playground`](apps/playground) | A SvelteKit application with a page for every component                                  |
| [`apps/checks`](apps/checks)         | Checks of the built playground that no test browser can make, and of the packed packages |
| [`specs/`](specs)                    | The specifications, and the tracker of what is decided and built                         |
| [`AGENTS.md`](AGENTS.md)             | The working rules of the repository                                                      |

## Development

Node 24 or later and pnpm 12.

```bash
pnpm install
pnpm exec playwright install chromium firefox webkit
pnpm dev
```

`pnpm dev` runs the playground. Before a change is done, all of these pass:

| Command      | What it does                                                    |
| ------------ | --------------------------------------------------------------- |
| `pnpm fmt`   | Formats code and specifications with oxfmt                      |
| `pnpm lint`  | Type-aware oxlint. The gate is no warnings                      |
| `pnpm check` | The types, with svelte-check and tsc                            |
| `pnpm test`  | The tests: in Node, in three browsers, and rendered on a server |
| `pnpm build` | Builds every package and runs publint on each                   |

The specifications come first: [`specs/README.md`](specs/README.md) says
what is built and what is next, and a component is built from its spec.

Three workflows run on GitHub: the gates with a content security policy
over the playground, Safari in the iOS Simulator, and the screen readers.
The first also packs the packages and installs them into an application
outside the workspace (`pnpm --filter checks packed`), which is how a
project gets them.

## Releasing

All packages are released together, at one version.

```bash
pnpm release 1.0.0-alpha.1
git push --follow-tags
```

`pnpm release` runs the gates on `main`, writes the version into every
package, commits and tags `v<version>`. Pushing the tag starts the publish
workflow, which runs the gates again, tries the packed packages in an
application of their own, and publishes to npm: a version with a suffix
under the `next` tag, any other as `latest`.

## License

Apache-2.0. See [LICENSE](LICENSE) and [NOTICE](NOTICE).
