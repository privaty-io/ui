<script lang="ts">
  import { DEV } from "esm-env";
  import { tick, untrack } from "svelte";
  import type { Attachment } from "svelte/attachments";
  import { announce } from "../announcer/announcer.js";
  import { getUiConfig } from "../config/context.svelte.js";
  import type { UiIcons } from "../config/types.js";
  import { useDefaults } from "../config/use-defaults.js";
  import { focusQuietly, watchModality } from "../focus-scope/focus.js";
  import { formatNumber } from "../formatting/number.js";
  import Icon from "../icon/icon.svelte";
  import { useRecipe } from "../recipes/use-recipe.js";
  import Select from "../select/select.svelte";
  import { paginationRecipe, pressableRecipe } from "../theme/recipes.js";
  import { fitLayout, watchWidth, type PagingLayout } from "./layout.js";
  import {
    countPages,
    pageForSize,
    pageSlots,
    pageWithin,
    rowsPerPage,
    sizeChoices,
  } from "./pages.js";
  import { paginationDefaultable, type PaginationProps } from "./types.js";

  type Part = "first" | "previous" | "item" | "next" | "last";

  interface Step {
    part: Exclude<Part, "item">;
    to: number;
    name: string;
    icon: keyof UiIcons;
    /** The first and last controls are the ones a narrow row drops. */
    slot: "end" | "step";
  }

  let {
    page: pageProp = $bindable(),
    pageCount,
    total,
    pageSize: pageSizeProp = $bindable(),
    pageSizeOptions,
    siblings,
    boundaries,
    firstLast: firstLastProp,
    href,
    disabled = false,
    size: sizeProp,
    onpagechange,
    onpagesizechange,
    class: className,
    classes,
    ref = $bindable(),
    ...rest
  }: PaginationProps = $props();

  const config = getUiConfig();
  const defaults = useDefaults("Pagination", paginationDefaultable);
  const recipe = useRecipe(paginationRecipe);
  const pressable = useRecipe(pressableRecipe);
  let root = $state<HTMLElement | null>(null);
  let list = $state<HTMLUListElement | null>(null);
  // Which form the row has room for. Nothing until it has been measured, on a server too:
  // the full form is what is written there.
  let layout = $state<PagingLayout>();

  const labels = $derived(config.labels.pagination);
  const size = $derived(sizeProp ?? defaults()?.size);
  const firstLast = $derived(firstLastProp ?? defaults()?.firstLast ?? false);
  const sizes = $derived(pageSizeOptions ?? defaults()?.pageSizeOptions);
  const pageSize = $derived(rowsPerPage(pageSizeProp ?? defaults()?.pageSize));
  const count = $derived(countPages(pageCount, total, pageSize));
  // What is shown is a page there is. The prop is the consumer's, and is left as it is.
  const page = $derived(pageWithin(pageProp, count));
  const slots = $derived(
    pageSlots(page, count, siblings ?? defaults()?.siblings, boundaries ?? defaults()?.boundaries),
  );
  const written = (value: number): string => formatNumber(value, { locale: config.locale });
  const status = $derived(labels.status(written(page), written(count)));
  const choices = $derived(
    sizes?.length === undefined
      ? undefined
      : sizeChoices(sizes, pageSize).map((value) => ({ value, label: written(value) })),
  );
  const before = $derived<Step[]>([
    ...(firstLast
      ? [{ part: "first", to: 1, name: labels.first, icon: "chevronsLeft", slot: "end" } as const]
      : []),
    { part: "previous", to: page - 1, name: labels.previous, icon: "chevronLeft", slot: "step" },
  ]);
  const after = $derived<Step[]>([
    { part: "next", to: page + 1, name: labels.next, icon: "chevronRight", slot: "step" },
    ...(firstLast
      ? [
          {
            part: "last",
            to: count,
            name: labels.last,
            icon: "chevronsRight",
            slot: "end",
          } as const,
        ]
      : []),
  ]);

  $effect(() => {
    watchModality();
    if (DEV && pageCount === undefined && total === undefined) {
      console.warn(
        "[@privaty/ui] Pagination: neither pageCount nor total is given, so there is one page.",
      );
    }
  });

  // Said when the page changes, however it did: by a press here, or by a link that was
  // followed. Nothing is said for the page a pagination starts on.
  let said: string | undefined;
  $effect(() => {
    const text = status;
    untrack(() => {
      if (said !== undefined && said !== text) announce(text);
      said = text;
    });
  });

  function measure(): void {
    if (!root || !list) return;
    const next = fitLayout(root, list);
    if (next.compact !== layout?.compact || next.trimmed !== layout.trimmed) layout = next;
  }

  const fit: Attachment<HTMLElement> = (node) => watchWidth(node, measure);

  // What stands in the row has changed, and with it what there is room for.
  $effect(() => {
    void [slots.length, firstLast, size, choices?.length, status];
    untrack(() => {
      if (layout) measure();
    });
  });

  function go(to: number): void {
    pageProp = to;
    onpagechange?.(to, {});
  }

  function press(event: MouseEvent, to: number, idle: boolean, numbered: boolean): void {
    if (idle) return;
    const held = document.activeElement === event.currentTarget;
    go(to);
    if (!numbered || !held) return;
    // The slots keep their elements, so the number may stand in another one now. Focus
    // follows the number.
    void tick().then(() => {
      const control = list?.querySelector<HTMLElement>(`[data-page="${String(to)}"]`);
      if (control && document.activeElement !== control) focusQuietly(control);
    });
  }

  function resize(next: number | null): void {
    if (next === null || next === pageSize) return;
    // The first row of the page the user is on stays on screen.
    const moved = pageForSize(page, pageSize, next);
    pageSizeProp = next;
    onpagesizechange?.(next, {});
    // Where pages are links the address says which one it is, and is the consumer's to change.
    if (!href && moved !== page) go(moved);
  }
</script>

{#snippet control(part: Part, to: number, name: string, icon?: keyof UiIcons)}
  {@const current = part === "item" && to === page}
  {@const off = disabled || to < 1 || to > count || (part !== "item" && to === page)}
  {@const look = pressable.root(undefined, recipe.part(part, classes?.[part]))}
  {#if href}
    <!-- An anchor has no disabled state. Without href it cannot be followed or focused: the
         role keeps it a link for assistive technology, and the tab index its place. -->
    <a
      data-ui="pagination.{part}"
      data-page={part === "item" ? to : undefined}
      href={off || current ? undefined : href(to)}
      role={off || current ? "link" : undefined}
      tabindex={off || current ? 0 : undefined}
      aria-label={name}
      aria-current={current ? "page" : undefined}
      aria-disabled={off || current ? "true" : undefined}
      class={look}
    >
      {#if icon}<Icon {icon} />{:else}{written(to)}{/if}
    </a>
  {:else}
    <button
      type="button"
      data-ui="pagination.{part}"
      data-page={part === "item" ? to : undefined}
      aria-label={name}
      aria-current={current ? "page" : undefined}
      aria-disabled={off ? "true" : undefined}
      class={look}
      onclick={(event) => {
        press(event, to, off || current, part === "item");
      }}
    >
      {#if icon}<Icon {icon} />{:else}{written(to)}{/if}
    </button>
  {/if}
{/snippet}

<nav
  data-ui="pagination"
  aria-label={labels.label}
  {...rest}
  bind:this={
    () => root,
    (node) => {
      root = node;
      ref = node;
    }
  }
  data-size={size}
  data-layout={layout ? (layout.compact ? "compact" : "full") : undefined}
  data-trimmed={layout?.trimmed === true ? "" : undefined}
  class={recipe.root({ size }, className)}
  {@attach fit}
>
  {#if choices}
    <div data-ui="pagination.page-size" class={recipe.part("pageSize", classes?.pageSize)}>
      <Select
        label={labels.pageSize}
        labelPlacement="start"
        {size}
        options={choices}
        value={pageSize}
        clearable={false}
        readonly={disabled}
        onvaluechange={resize}
      />
    </div>
  {/if}
  <ul bind:this={list} data-ui="pagination.list" class={recipe.part("list", classes?.list)}>
    {#each before as step (step.part)}
      <li data-slot={step.slot}>{@render control(step.part, step.to, step.name, step.icon)}</li>
    {/each}
    <!-- A slot keeps its element, and the number in it changes. Keyed by number, the element
         of the page that was current would move a slot on while its fill fades, and the mark
         would be seen there first. -->
    {#each slots as slot, index (index)}
      {#if typeof slot === "number"}
        <li data-slot="page">{@render control("item", slot, labels.page(written(slot)))}</li>
      {:else}
        <li data-slot="gap" aria-hidden="true">
          <span data-ui="pagination.ellipsis" class={recipe.part("ellipsis", classes?.ellipsis)}>
            <Icon icon="more" />
          </span>
        </li>
      {/if}
    {/each}
    <li data-slot="status">
      <span data-ui="pagination.status" class={recipe.part("status", classes?.status)}>
        {status}
      </span>
    </li>
    {#each after as step (step.part)}
      <li data-slot={step.slot}>{@render control(step.part, step.to, step.name, step.icon)}</li>
    {/each}
  </ul>
</nav>
