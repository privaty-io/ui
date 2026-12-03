<!-- A fieldset holding one of each thing it has to reach, and optionally a fieldset inside. -->
<script lang="ts">
  import Reader from "../field/context-reader.fixture.svelte";
  import Field from "../field/field.svelte";
  import TextInput from "../text-input/text-input.svelte";
  import type { TextInputProps } from "../text-input/types.js";
  import Fieldset from "./fieldset.svelte";
  import type { FieldsetProps } from "./types.js";

  interface Props {
    outer?: Partial<FieldsetProps>;
    inner?: Partial<FieldsetProps>;
    /** Props of the TextInput in the outer fieldset, and of the one in the inner. */
    first?: Partial<TextInputProps>;
    second?: Partial<TextInputProps>;
    onsend?: (names: string[]) => void;
    ref?: HTMLFieldSetElement | null;
  }

  let { outer = {}, inner, first = {}, second = {}, onsend, ref = $bindable() }: Props = $props();
</script>

<form
  onsubmit={(event) => {
    event.preventDefault();
    onsend?.([...new FormData(event.currentTarget).keys()]);
  }}
>
  <Fieldset label="Outer" {...outer} bind:ref>
    <TextInput label="First" name="first" value="1" {...first} />
    <Field label="Custom">
      {#snippet children({ props })}
        <input {...props} name="custom" value="c" data-test="custom" />
      {/snippet}
    </Field>
    <input name="native" value="n" aria-label="Native" data-test="native" />
    <button type="button" data-test="button">Press</button>
    {#if inner}
      <Fieldset label="Inner" {...inner}>
        <TextInput label="Second" name="second" value="2" {...second} />
        <Reader />
      </Fieldset>
    {:else}
      <Reader />
    {/if}
  </Fieldset>
  <button type="submit">Submit</button>
</form>
