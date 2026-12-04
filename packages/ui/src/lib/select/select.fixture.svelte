<!-- A Select bound to state of the page it is on, with something to tab to on either side. -->
<script lang="ts">
  import { Field, type FieldProps, fruits, type PageProps } from "./select.fixture.js";

  const {
    select = {},
    initial = null,
    refuse = false,
    footer = false,
    custom = false,
  }: PageProps = $props();

  // svelte-ignore state_referenced_locally
  let value = $state(initial);
  let open = $state(false);
  let query = $state("");
  let made = $state(0);

  export function set(next: string | null): void {
    value = next;
  }

  export function setOpen(next: boolean): void {
    open = next;
  }
</script>

{#snippet foot({ close }: { close: () => void })}
  <button type="button" data-test="create" onclick={() => (made += 1)}>Create</button>
  <button type="button" data-test="done" onclick={close}>Done</button>
{/snippet}

{#snippet row({
  option,
  selected,
  active,
  query: text,
}: Parameters<NonNullable<FieldProps["option"]>>[0])}
  <span data-test-label>{option.label}</span>
  <span data-test="row-state">{selected ? "selected" : ""} {active ? "active" : ""} {text}</span>
{/snippet}

{#snippet shown({ option }: Parameters<NonNullable<FieldProps["selection"]>>[0])}
  <span data-test="selection">Chosen: {option.label}</span>
{/snippet}

{#snippet nothing({ query: text }: { query: string })}
  <span data-test="nothing">Nothing for "{text}"</span>
{/snippet}

<div style:--ui-duration-fast="0s" style:--ui-duration-normal="0s" style:--ui-duration-slow="0s">
  <button type="button" data-test="before">Before</button>
  <Field
    label="Fruit"
    options={fruits}
    footer={footer ? foot : undefined}
    option={custom ? row : undefined}
    selection={custom ? shown : undefined}
    empty={custom ? nothing : undefined}
    {...select}
    bind:value
    bind:open={
      () => open,
      (next) => {
        if (!refuse) open = next;
      }
    }
    bind:query
  />
  <button type="button" data-test="after">After</button>
</div>
<output data-test="value">{JSON.stringify(value)}</output>
<output data-test="state">{String(open)} "{query}" {made}</output>
