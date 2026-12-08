<!-- Internal. One entry of the filter as a chip: a tag of core's that can be taken away, and
     pressed to change the condition it stands for. -->
<script lang="ts">
  import { Popover, Tag } from "@privaty/ui";
  import type { QueryStateEntry } from "../state/types.js";
  import FilterEditor from "./filter-editor.svelte";
  import { conditionText } from "./text.js";
  import type { BarTools } from "./tools.js";

  interface Props {
    tools: BarTools;
    index: number;
    entry: QueryStateEntry;
    disabled: boolean;
    /** Whether the editor of this chip is open. */
    open: boolean;
    onopen: (open: boolean) => void;
    onremove: () => void;
  }

  const { tools, index, entry, disabled, open, onopen, onremove }: Props = $props();

  const uid = $props.id();
  const text = $derived(
    entry.kind === "condition"
      ? conditionText(tools.wording, entry.condition)
      : tools.labels.custom,
  );

  function removeByKey(event: KeyboardEvent): void {
    if (event.key !== "Delete" && event.key !== "Backspace") return;
    event.preventDefault();
    onremove();
  }
</script>

<li data-ui="filter-bar.chip" class={tools.part("chip")}>
  {#if disabled}
    <!-- Nothing to press: without an `onclick` the label is text, and the button is disabled. -->
    <Tag size={tools.size} disabled {onremove}>{text}</Tag>
  {:else if entry.kind === "custom"}
    <!-- A group the editor cannot show. It can be taken away, and not opened. -->
    <Tag size={tools.size} {onremove}>{text}</Tag>
  {:else}
    <Popover
      title={tools.labels.editTitle}
      placement="bottom-start"
      presentation="auto"
      bind:open={() => open, onopen}
    >
      {#snippet trigger({ props })}
        <Tag {...props} size={tools.size} {onremove} onkeydown={removeByKey}>{text}</Tag>
      {/snippet}
      {#snippet children({ close })}
        <FilterEditor {tools} {index} valueId="{uid}-value" {close} />
      {/snippet}
    </Popover>
  {/if}
</li>
