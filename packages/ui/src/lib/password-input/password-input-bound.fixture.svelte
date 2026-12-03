<!-- A PasswordInput whose `revealed` is bound to state of the page it is on. -->
<script lang="ts">
  import PasswordInput from "./password-input.svelte";
  import type { PasswordInputProps } from "./types.js";

  interface Props {
    /** Props of the input. */
    input?: Partial<PasswordInputProps>;
  }

  const { input = {} }: Props = $props();

  let revealed = $state(false);

  export function set(next: boolean): void {
    revealed = next;
  }
</script>

<PasswordInput
  label="Password"
  autocomplete="current-password"
  value="secret"
  {...input}
  bind:revealed
/>
<output data-test="revealed">{revealed}</output>
