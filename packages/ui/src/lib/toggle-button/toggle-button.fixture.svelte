<!-- A toggle button bound the way a page binds it, with a way to refuse what the user asks for. -->
<script lang="ts">
  import ToggleButton from "./toggle-button.svelte";

  interface Props {
    initial?: boolean;
    /** Keep the state as it is, whatever the user does. */
    refuse?: boolean;
    onpressedchange?: (pressed: boolean) => void;
  }

  const { initial, refuse = false, onpressedchange }: Props = $props();

  // svelte-ignore state_referenced_locally
  let pressed = $state(initial);
</script>

<ToggleButton
  bind:pressed={
    () => pressed,
    (next) => {
      if (!refuse) pressed = next;
    }
  }
  {onpressedchange}>Bold</ToggleButton
>
<button type="button" data-test="outside" onclick={() => (pressed = pressed !== true)}>Flip</button>
<output data-test="state">{String(pressed)}</output>
