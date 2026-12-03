<!-- A page with a Dialog, something before and after it, and what the modal tests need around
     it: a second dialog and a popover inside, a notice above, and a tall page behind. -->
<script lang="ts">
  import Button from "../button/button.svelte";
  import { exemptAttribute } from "../layers/modality.js";
  import Popover from "../popover/popover.svelte";
  import Dialog from "./dialog.svelte";
  import type { DialogProps } from "./types.js";

  interface Props {
    /** Props of the dialog. */
    dialog?: Partial<DialogProps>;
    initial?: boolean;
    /** The page keeps the dialog open: a close through the binding is not taken. */
    refuse?: boolean;
    /** What is inside: a form with a field, text only, a tall block, or a field under one. */
    content?: "form" | "text" | "long" | "deep";
    footed?: boolean;
    /** A dialog and a popover inside the first one. */
    nested?: boolean;
    /** A popover of its own in the page, outside the dialog. */
    outside?: boolean;
    /** A region of notices, in the top layer before the dialog opens. */
    notice?: boolean;
    /** The trigger is in the page. */
    triggered?: boolean;
    /** The page is taller than the viewport. */
    tall?: boolean;
    duration?: string;
  }

  const {
    dialog = {},
    initial = false,
    refuse = false,
    content = "form",
    footed = false,
    nested = false,
    outside = false,
    notice = false,
    triggered = true,
    tall = false,
    duration = "0s",
  }: Props = $props();

  // svelte-ignore state_referenced_locally
  let open = $state(initial);
  let innerOpen = $state(false);
  let popoverOpen = $state(false);
  let submitted = $state("");
  let pressed = $state(0);

  export function set(next: boolean): void {
    open = next;
  }

  const show = (node: HTMLElement): void => {
    node.showPopover();
  };
</script>

{#snippet body({ close }: { close: () => void })}
  {#if content === "form"}
    <form
      id="details"
      onsubmit={(event) => {
        event.preventDefault();
        submitted = String(new FormData(event.currentTarget).get("name"));
      }}
    >
      <input data-test="first" name="name" aria-label="Name" />
    </form>
    <button type="button" data-test="done" onclick={close}>Done</button>
  {:else if content === "long"}
    <div data-test="long" style="height: 3000px">Long</div>
  {:else if content === "deep"}
    <div style="height: 900px">Tall</div>
    <input data-test="deep" aria-label="Last" />
  {:else}
    <p data-test="text">Only text</p>
  {/if}
  {#if nested}
    <Dialog title="Inner" bind:open={innerOpen}>
      {#snippet trigger({ props })}
        <Button {...props} data-test="inner-trigger">Inner</Button>
      {/snippet}
      <button type="button" data-test="inner-button">Inside the inner one</button>
    </Dialog>
    <Popover title="Panel" bind:open={popoverOpen}>
      {#snippet trigger({ props })}
        <Button {...props} data-test="popover-trigger">Panel</Button>
      {/snippet}
      <button type="button" data-test="popover-button">In the panel</button>
    </Popover>
  {/if}
{/snippet}

{#snippet actions({ close }: { close: () => void })}
  <button type="button" data-test="cancel" onclick={close}>Cancel</button>
  <button type="submit" form="details" data-test="save">Save</button>
{/snippet}

<div
  style:--ui-duration-normal={duration}
  style:--ui-duration-slow={duration}
  style:min-height={tall ? "300vh" : undefined}
  class="p-4"
>
  <button type="button" data-test="before">Before</button>
  <Dialog
    title="Edit details"
    children={body}
    footer={footed ? actions : undefined}
    {...dialog}
    bind:open={
      () => open,
      (next) => {
        if (next || !refuse) open = next;
      }
    }
  >
    {#snippet trigger({ props })}
      {#if triggered}<Button {...props} data-test="trigger">Edit</Button>{/if}
    {/snippet}
  </Dialog>
  <button type="button" data-test="after">After</button>
  {#if outside}
    <Popover title="Outside" closeOnFocusOut={false}>
      {#snippet trigger({ props })}
        <Button {...props} data-test="outside-trigger">Outside</Button>
      {/snippet}
      <p data-test="outside-content">Outside the dialog</p>
    </Popover>
  {/if}
  <div data-test="wide" style="width: 100%; height: 1px"></div>
  <output data-test="state">{String(open)} {String(innerOpen)} {String(popoverOpen)}</output>
  <output data-test="submitted">{submitted}</output>
  <output data-test="pressed">{pressed}</output>
</div>
{#if notice}
  <div
    {...{ [exemptAttribute]: "" }}
    data-test="notice"
    popover="manual"
    style="position: fixed; inset: auto 8px 8px auto; margin: 0"
    {@attach show}
  >
    <button type="button" data-test="notice-button" onclick={() => (pressed += 1)}>Undo</button>
  </div>
{/if}
