<!-- A control the library does not have, built on core's `Field` by the five points of the
     wiring's contract: it shows `value` and follows it, reports the user's changes and commits,
     takes `error` and `readonly`, hands unknown props to its input, and names that input. -->
<script lang="ts">
  import { Field } from "@privaty/ui";
  import type { CodeInputProps } from "./code-input.fixture.js";

  let {
    label,
    value,
    name,
    form,
    error,
    readonly,
    onvaluechange,
    onvaluecommit,
    ...rest
  }: CodeInputProps = $props();

  // What the text was when the user began to change it: nothing else is theirs to commit.
  let base: string | undefined;
</script>

<Field {label} {error} {readonly}>
  {#snippet children({ props })}
    <input
      {...props}
      {...rest}
      data-test="code"
      type="text"
      {name}
      {form}
      value={value ?? ""}
      oninput={(event) => {
        base ??= value ?? "";
        onvaluechange?.(event.currentTarget.value);
      }}
      onblur={(event) => {
        const text = event.currentTarget.value;
        if (base !== undefined && text !== base) onvaluecommit?.(text);
        base = undefined;
      }}
    />
  {/snippet}
</Field>
