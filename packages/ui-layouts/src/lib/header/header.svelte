<script lang="ts">
  import { ThemeToggle, Tile } from "@privaty/ui";
  import { useDefaults, useRecipe } from "@privaty/ui/recipes";
  import { tick } from "svelte";
  import Content from "../internal/content.svelte";
  import { onOneLine, watchRow } from "../internal/row.js";
  import { warn } from "../internal/warn.js";
  import { extendNavScope } from "../nav/context.js";
  import { headerRecipe } from "../theme/recipes.js";
  import type { HeaderProps } from "./types.js";

  let {
    title,
    description,
    homeHref,
    themeToggle: themeToggleProp,
    leading,
    brand,
    children,
    actions,
    class: className,
    classes,
    ref = $bindable(),
    ...rest
  }: HeaderProps = $props();

  const defaults = useDefaults("Header", ["themeToggle"]);
  const recipe = useRecipe(headerRecipe);
  const themeToggle = $derived(themeToggleProp ?? defaults()?.themeToggle ?? false);

  // A list in a bar lies along it, unless it says otherwise.
  extendNavScope({ inHeader: () => true, orientation: () => "horizontal" });

  // The component's own hold on its element. `ref` is the consumer's.
  let element = $state<HTMLElement | null>(null);

  // The forms of the row, widest first: everything on one line, the same without the
  // description, and the content on a line of its own under brand and actions.
  const forms = ["full", "brief", "wrapped"] as const;
  let form = $state<(typeof forms)[number]>();

  /** Tries the forms on, and leaves the row wearing the first in which it is one line. */
  function fit(row: HTMLElement): (typeof forms)[number] {
    for (const next of forms) {
      row.dataset.form = next;
      if (next === "wrapped" || onOneLine(row)) return next;
    }
    return "wrapped";
  }

  $effect(() => {
    const row = element;
    if (!row) return;
    return watchRow(row, () => {
      form = fit(row);
    });
  });

  // What comes after the brand, in the order it is seen in: `Tab` goes that way too. The two
  // are keyed, so a change of form moves them and creates neither again.
  const order = $derived(form === "wrapped" ? ["actions", "content"] : ["content", "actions"]);

  $effect(() => {
    if (homeHref === undefined || !brand || !element) return;
    const row = element;
    void tick().then(() => {
      const link = row.querySelector<HTMLElement>('[data-ui="header.brand"]');
      const named =
        link &&
        (link.textContent.trim() !== "" ||
          link.querySelector("[aria-label], [aria-labelledby], img[alt]:not([alt=''])"));
      if (link && !named) {
        warn("Header", "the brand is a link with no name. Give what is in it an aria-label.");
      }
    });
  });
</script>

<Tile
  data-ui="header"
  {...rest}
  role={rest.role ?? "banner"}
  bind:ref={
    () => element,
    (node) => {
      element = node ?? null;
      ref = node;
    }
  }
  data-form={form}
  data-wrapped={form === "wrapped" ? "" : undefined}
  class={recipe.root(undefined, className)}
>
  {#if leading}
    <div data-ui="header.leading" class={recipe.part("leading", classes?.leading)}>
      {@render leading()}
    </div>
  {/if}
  {#if brand || title !== undefined || description !== undefined}
    <svelte:element
      this={homeHref === undefined ? "div" : "a"}
      href={homeHref}
      data-ui="header.brand"
      class={recipe.part("brand", classes?.brand)}
    >
      {#if brand}
        {@render brand()}
      {:else}
        <span data-ui="header.title" class={recipe.part("title", classes?.title)}>
          <Content value={title} />
        </span>
        {#if description !== undefined}
          <span
            data-ui="header.description"
            class={recipe.part("description", classes?.description)}
          >
            <Content value={description} />
          </span>
        {/if}
      {/if}
    </svelte:element>
  {/if}
  {#each order as part (part)}
    {#if part === "content"}
      {#if children}
        <div data-ui="header.content" class={recipe.part("content", classes?.content)}>
          {@render children()}
        </div>
      {/if}
    {:else if actions || themeToggle}
      <div data-ui="header.actions" class={recipe.part("actions", classes?.actions)}>
        {@render actions?.()}
        {#if themeToggle}<ThemeToggle />{/if}
      </div>
    {/if}
  {/each}
</Tile>
