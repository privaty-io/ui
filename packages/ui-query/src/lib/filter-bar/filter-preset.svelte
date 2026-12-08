<!-- Internal. One preset of the state: a toggle, or a choice of one among several. What it
     shows is read from the filter, so a value from elsewhere sets it as well. -->
<script lang="ts">
  import { Select, ToggleButton } from "@privaty/ui";
  import type { AnyQueryPreset } from "../state/types.js";
  import type { BarTools } from "./tools.js";

  interface Props {
    tools: BarTools;
    preset: AnyQueryPreset;
    disabled: boolean;
  }

  const { tools, preset, disabled }: Props = $props();

  const held = $derived(tools.queryState.presetState[preset.key]);
  const options = $derived(
    preset.type === "select"
      ? preset.options.map((option) => ({
          value: option.value,
          label: option.label ?? option.value,
        }))
      : [],
  );
</script>

<div data-ui="filter-bar.preset" class={tools.part("preset")}>
  {#if preset.type === "select"}
    <Select
      label={preset.label}
      labelPlacement="start"
      {options}
      {disabled}
      clearable={false}
      value={typeof held === "string" ? held : null}
      onvaluechange={(value) => {
        if (value !== null) tools.queryState.setPreset(preset.key, value);
      }}
    />
  {:else}
    <ToggleButton
      icon={preset.icon}
      size={tools.size}
      {disabled}
      pressed={held === true}
      onpressedchange={(pressed) => {
        tools.queryState.setPreset(preset.key, pressed);
      }}
    >
      {preset.label}
    </ToggleButton>
  {/if}
</div>
