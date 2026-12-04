<!-- Internal. The top of a modal surface: its title, its description and its close button.
     A popup that opens as a sheet has the same one. -->
<script lang="ts">
  import { getUiConfig } from "../config/context.svelte.js";
  import IconButton from "../icon-button/icon-button.svelte";
  import Content from "../internal/content.svelte";
  import type { ModalHeaderProps } from "./types.js";

  const {
    overlay,
    partsName,
    id,
    title,
    description,
    closeLabel,
    grip = false,
    lead,
    part,
  }: ModalHeaderProps = $props();

  const config = getUiConfig();
</script>

{#if title !== undefined || description !== undefined || closeLabel !== undefined}
  <div data-ui="{partsName}.header" data-swipe-grip={grip ? "" : undefined} class={part("header")}>
    {#if lead}{@render lead()}{/if}
    {#if title !== undefined}
      <h2 id="{id}-title" data-ui="{partsName}.title" class={part("title")}>
        <Content value={title} />
      </h2>
    {/if}
    {#if description !== undefined}
      <p id="{id}-description" data-ui="{partsName}.description" class={part("description")}>
        <Content value={description} />
      </p>
    {/if}
    {#if closeLabel !== undefined}
      <IconButton
        data-ui="{partsName}.close"
        data-layer-close
        icon={config.icons.close}
        label={closeLabel}
        size="sm"
        class={part("close")}
        onclick={overlay.close}
      />
    {/if}
  </div>
{/if}
