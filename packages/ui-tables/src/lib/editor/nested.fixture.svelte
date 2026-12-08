<script lang="ts">
  import { TextInput } from "@privaty/ui";
  import Column from "../column/column.svelte";
  import Table from "../table/table.svelte";
  import type { TableDetailArgs } from "../table/types.js";
  import { wholes, type NestedPage, type Piece, type Whole } from "./nested.fixture.js";
  import type { ColumnEditorArgs, TableEditing } from "./types.js";

  let { onwhole, onpiece }: NestedPage = $props();

  // Both editors are open from the start: the first row's, and the one of its first piece.
  let outer = $state<TableEditing>({ mode: "edit", key: 1 });
  let inner = $state<TableEditing>({ mode: "edit", key: 10 });
</script>

{#snippet whole({ wire }: ColumnEditorArgs<Whole>)}
  <TextInput {...wire.field()} />
{/snippet}

{#snippet piece({ wire }: ColumnEditorArgs<Piece>)}
  <TextInput {...wire.field()} />
{/snippet}

{#snippet pieces({ row }: TableDetailArgs<Whole>)}
  <Table
    rows={row.pieces}
    aria-label="Pieces of {row.name}"
    onupdate={onpiece}
    bind:editing={inner}
  >
    <Column field="name" label="Piece" rowHeader editor={piece} />
  </Table>
{/snippet}

<div style="--ui-duration-fast: 0s; --ui-duration-normal: 0s; --ui-duration-slow: 0s">
  <Table
    rows={wholes}
    aria-label="Wholes"
    onupdate={onwhole}
    bind:editing={outer}
    expanded={[1]}
    detail={pieces}
  >
    <Column field="name" label="Name" rowHeader editor={whole} />
  </Table>
</div>
