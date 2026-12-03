<!-- A dialog and a popover written inside a small box that clips, is transformed and contains
     its paint, in a theme and a density of its own. -->
<script lang="ts">
  import Button from "../button/button.svelte";
  import Dialog from "../dialog/dialog.svelte";
  import Popover from "../popover/popover.svelte";
</script>

<div
  data-test="box"
  data-theme="dark"
  data-ui-density="compact"
  style="overflow: hidden; transform: translateX(0); contain: paint; width: 14rem; height: 3rem"
  style:--ui-duration-fast="0s"
  style:--ui-duration-normal="0s"
>
  <Dialog title="In a box">
    {#snippet trigger({ props })}
      <Button {...props} data-test="dialog-trigger">Dialog</Button>
    {/snippet}
    <p data-test="dialog-content">In the top layer</p>
  </Dialog>
  <Popover title="In a box">
    {#snippet trigger({ props })}
      <Button {...props} data-test="popover-trigger">Popover</Button>
    {/snippet}
    <div data-test="popover-content" style="width: 18rem; height: 6rem">In the top layer</div>
  </Popover>
</div>
