<!-- A search field in a popover, for the two things Escape does there. -->
<script lang="ts">
  import Button from "../button/button.svelte";
  import Popover from "../popover/popover.svelte";
  import SearchInput from "./search-input.svelte";

  let open = $state(false);
  let value = $state("");
</script>

<div style:--ui-duration-fast="0s" style:--ui-duration-normal="0s" class="p-4">
  <Popover title="Find" bind:open>
    {#snippet trigger({ props })}
      <Button {...props} data-test="trigger">Find</Button>
    {/snippet}
    <SearchInput label="Search" bind:value />
  </Popover>
  <output data-test="state">{String(open)} {value}</output>
</div>
