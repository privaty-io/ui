<!-- A container that sets field context without being a fieldset, with one of itself inside. -->
<script lang="ts">
  import TextInput from "../text-input/text-input.svelte";
  import type { TextInputProps } from "../text-input/types.js";
  import Reader from "./context-reader.fixture.svelte";
  import Self from "./context.fixture.svelte";
  import { type FieldContext, setFieldContext } from "./context.svelte.js";

  interface Props {
    values: FieldContext | (() => FieldContext);
    /** Context for a second container inside this one. */
    inner?: FieldContext;
    /** Props of the field inside the innermost container. */
    field?: Partial<TextInputProps>;
  }

  const { values, inner, field = {} }: Props = $props();

  // svelte-ignore state_referenced_locally
  setFieldContext(values);
</script>

{#if inner}
  <Self values={inner} {field} />
{:else}
  <TextInput label="Name" {...field} />
  <Reader />
{/if}
