<!-- Internal. What the actions cell of a row holds: the table's own actions, or the page's. -->
<script lang="ts" generics="Row">
  import { getUiConfig, IconButton } from "@privaty/ui";
  import { tableIcons, tableLabels } from "../config.js";
  import type { KeyedRow } from "./rows.js";
  import type { RowTools } from "./tools.js";

  interface Props {
    tools: RowTools<Row>;
    entry: KeyedRow<Row>;
    /** What the ids of the row's parts start with. */
    base: string;
    /** The id of the cell that says which row this is, where a column is the row header. */
    described: string | undefined;
  }

  const { tools, entry, base, described }: Props = $props();

  const config = getUiConfig();
  const labels = $derived(tableLabels(config));
  const icons = $derived(tableIcons(config));
</script>

{#snippet defaults()}
  {#if tools.editor.editable && entry.key !== undefined}
    {@const key = entry.key}
    <!-- No other editor opens while one is being saved. -->
    <IconButton
      id="{base}-edit"
      icon={icons.edit}
      label={labels.edit}
      data-action="edit"
      aria-describedby={described}
      disabled={tools.editor.saving}
      onclick={() => {
        tools.editor.start({ mode: "edit", key });
      }}
    />
  {/if}
  {#if tools.deletable}
    <IconButton
      icon={icons.delete}
      label={labels.delete}
      tone="critical"
      data-action="delete"
      aria-describedby={described}
      loading={tools.removal.busy(entry.name)}
      onclick={(event) => {
        tools.removal.press(entry, event.currentTarget);
      }}
    />
  {/if}
{/snippet}

<div>
  {#if tools.actions}
    {@render tools.actions({ row: entry.row, key: entry.key, defaults })}
  {:else}
    {@render defaults()}
  {/if}
</div>
