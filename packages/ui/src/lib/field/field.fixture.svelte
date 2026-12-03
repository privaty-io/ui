<!-- A Field around each kind of control a project might put in one. -->
<script lang="ts">
  import Field from "./field.svelte";
  import Forwarding from "./forwarding.fixture.svelte";
  import type { FieldProps } from "./types.js";

  interface Props extends Omit<FieldProps, "children"> {
    control?: "input" | "textarea" | "button" | "div" | "component" | "none";
    /** Called when the button control is clicked. */
    onpress?: () => void;
  }

  let { control = "input", onpress, ref = $bindable(), ...rest }: Props = $props();

  let field = $state<Field>();

  export function focusControl(): void {
    field?.focus();
  }
</script>

<Field bind:this={field} bind:ref {...rest}>
  {#snippet children({ props, invalid, required, disabled, readonly, floated })}
    {#if control === "input"}
      <input {...props} data-test="control" placeholder="Type here" />
    {:else if control === "textarea"}
      <textarea {...props} data-test="control"></textarea>
    {:else if control === "button"}
      <button type="button" {...props} data-test="control" onclick={onpress}>Choose</button>
    {:else if control === "div"}
      <div
        {...props}
        data-test="control"
        role="slider"
        tabindex="0"
        aria-valuenow={1}
        data-state={JSON.stringify({ invalid, required, disabled, readonly, floated })}
      ></div>
    {:else if control === "component"}
      <Forwarding {...props} />
    {/if}
  {/snippet}
</Field>
