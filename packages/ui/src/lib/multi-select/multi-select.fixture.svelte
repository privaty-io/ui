<!-- A MultiSelect bound to state of the page it is on, with something to tab to on either
     side, in a box of a width the test chooses. -->
<script lang="ts">
  import { Field, type FieldProps, fruits, type PageProps } from "./multi-select.fixture.js";

  const {
    select = {},
    initial,
    footer = false,
    custom = false,
    width = "24rem",
  }: PageProps = $props();

  // svelte-ignore state_referenced_locally
  let value = $state(initial);
  let open = $state(false);
  let query = $state("");

  export function set(next: string[] | undefined): void {
    value = next;
  }
</script>

{#snippet foot({ close }: { close: () => void })}
  <button type="button" data-test="all" onclick={() => (value = [...fruits])}>All</button>
  <button type="button" data-test="done" onclick={close}>Done</button>
{/snippet}

{#snippet chip({ option }: Parameters<NonNullable<FieldProps["tag"]>>[0])}
  <span data-test="chip">#{option.label}</span>
{/snippet}

<div
  style:width
  style:margin="1rem"
  style:--ui-duration-fast="0s"
  style:--ui-duration-normal="0s"
  style:--ui-duration-slow="0s"
>
  <button type="button" data-test="before">Before</button>
  <Field
    label="Fruit"
    options={fruits}
    footer={footer ? foot : undefined}
    tag={custom ? chip : undefined}
    {...select}
    bind:value
    bind:open
    bind:query
  />
  <button type="button" data-test="after">After</button>
</div>
<output data-test="value">{JSON.stringify(value ?? null)}</output>
<output data-test="state">{String(open)} "{query}"</output>
