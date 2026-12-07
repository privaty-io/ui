<script lang="ts">
  import {
    Checkbox,
    CheckboxGroup,
    DateRangePicker,
    Fieldset,
    NumberInput,
    setUiConfig,
    TextInput,
  } from "@privaty/ui";
  import { HiddenInput } from "@privaty/ui-forms";
  import { untrack, type Snippet } from "svelte";
  import Column from "../column/column.svelte";
  import Table from "../table/table.svelte";
  import type { TableDetailArgs } from "../table/types.js";
  import { basic, type Control, type EditorPage, type Item } from "./editor.fixture.js";
  import type { ColumnEditorArgs, TableEditing, TableFormContentArgs } from "./types.js";

  let {
    rows,
    columns = basic,
    held = "bound",
    detailed = false,
    content = false,
    marker,
    box,
    config,
    editing: given,
    ...rest
  }: EditorPage = $props();

  // The page holds `editing` in state of its own, as a page does, and takes what a test sets.
  // A prop that the table wrote would be set back whenever the test changes another.
  // What it starts with is there at once: no effect runs on a server.
  let taken = untrack(() => given);
  let editing = $state<TableEditing | undefined>(taken);
  $effect.pre(() => {
    if (given === taken) return;
    taken = given;
    editing = given;
  });

  const around = untrack(() => config);
  if (around) setUiConfig(around);

  type Editor = Snippet<[ColumnEditorArgs<Item>]>;
  const editors: Record<Control, Editor> = { text, number, checked, list, range };
</script>

{#snippet text({ wire }: ColumnEditorArgs<Item>)}
  <TextInput {...wire.field()} />
{/snippet}

{#snippet number({ wire }: ColumnEditorArgs<Item>)}
  <NumberInput {...wire.number()} />
{/snippet}

{#snippet checked({ wire }: ColumnEditorArgs<Item>)}
  <Checkbox {...wire.checked()} />
{/snippet}

{#snippet list({ wire }: ColumnEditorArgs<Item>)}
  <CheckboxGroup {...wire.list()} options={["heavy", "sharp", "small", "new"]} />
{/snippet}

{#snippet range({ wire }: ColumnEditorArgs<Item>)}
  <DateRangePicker {...wire.range()} />
{/snippet}

{#snippet about({ row }: TableDetailArgs<Item>)}
  <div data-test="about">About {row.name}</div>
{/snippet}

{#snippet more({ mode, row }: TableFormContentArgs<Item>)}
  <HiddenInput name="source" value="{mode}:{row?.name ?? ''}" />
{/snippet}

{#snippet listed()}
  {#each columns as { control, ...column } (column.field)}
    <Column {...column} editor={control ? editors[control] : undefined} />
  {/each}
{/snippet}

{#snippet table()}
  {#if held === "bound"}
    <Table
      {rows}
      aria-label="Items"
      {...rest}
      bind:editing
      detail={detailed ? about : undefined}
      formContent={content ? more : undefined}
    >
      {@render listed()}
    </Table>
  {:else}
    <!-- Passed as a value, or not at all: the page is told through the callback. -->
    <Table
      {rows}
      aria-label="Items"
      {...rest}
      editing={held === "plain" ? editing : undefined}
      detail={detailed ? about : undefined}
      formContent={content ? more : undefined}
    >
      {@render listed()}
    </Table>
  {/if}
{/snippet}

<!-- What the page holds of `editing` is written on the box, for a test to read. A layer the
     table opens is there at once. -->
<div
  data-test="box"
  style="--ui-duration-fast: 0s; --ui-duration-normal: 0s; --ui-duration-slow: 0s"
  data-editing={JSON.stringify(editing ?? null)}
  class={box}
>
  {#if marker}
    <Fieldset label="Stock" {marker}>{@render table()}</Fieldset>
  {:else}
    {@render table()}
  {/if}
</div>
