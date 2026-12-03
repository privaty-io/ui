<script lang="ts">
  import { Button, Field, Fieldset, TextInput, ToggleButton, Tile } from "@privaty/ui";

  let disabled = $state(false);
  let readonly = $state(false);
</script>

<h1 class="sr-only">Fieldset</h1>

<Tile
  title="A named group"
  description="A native fieldset with a legend, and no layout of its own beyond the gap between its fields."
>
  <Fieldset label="Billing address" description="As it appears on your card">
    <TextInput label="Street" autocomplete="street-address" />
    <div class="grid gap-4 sm:grid-cols-[8rem_1fr]">
      <TextInput label="Postal code" autocomplete="postal-code" required />
      <TextInput label="City" autocomplete="address-level2" required />
    </div>
  </Fieldset>
</Tile>

<Tile
  title="Shared state"
  description="Disabled reaches every control inside, native ones included, and cannot be undone from inside. Read-only reaches the library's controls."
>
  <div class="grid gap-4">
    <div class="flex gap-2">
      <ToggleButton bind:pressed={disabled}>Disabled</ToggleButton>
      <ToggleButton bind:pressed={readonly}>Read-only</ToggleButton>
    </div>
    <Fieldset label="Profile" description="Locked while it is being saved" {disabled} {readonly}>
      <TextInput label="Name" value="Ada Lovelace" required />
      <TextInput label="Tries to stay enabled" value="disabled={false}" disabled={false} />
      <Field label="A native input in a Field">
        {#snippet children({ props })}
          <input type="range" {...props} class="w-full" />
        {/snippet}
      </Field>
      <div><Button>A button inside</Button></div>
    </Fieldset>
  </div>
</Tile>

<Tile
  title="Label placement, size and marker"
  description="Set once for the fields inside. An explicit prop on a field wins, and an inner fieldset inherits what it does not set."
>
  <div class="grid gap-6 lg:grid-cols-2">
    <Fieldset label="Floating, small" labelPlacement="floating" size="sm">
      <TextInput label="Name" />
      <TextInput label="Email" type="email" value="ada@example.com" />
      <TextInput label="This one is on top" labelPlacement="top" />
    </Fieldset>
    <Fieldset
      label="Start, optional marked"
      labelPlacement="start"
      marker="optional"
      class="[--ui-field-label-width:8rem]"
    >
      <TextInput label="Name" required />
      <TextInput label="Nickname" />
      <Fieldset label="Nested: inherits both">
        <TextInput label="Street" required />
        <TextInput label="Floor" />
      </Fieldset>
    </Fieldset>
  </div>
</Tile>

<Tile title="Without a visible legend" description="Named with aria-label: a dense filter row.">
  <Fieldset
    aria-label="Filters"
    size="sm"
    labelPlacement="floating"
    classes={{ content: "flex flex-wrap gap-2" }}
  >
    <TextInput label="Name" class="w-40" />
    <TextInput label="City" class="w-40" />
    <TextInput label="Postal code" class="w-32" />
    <Button size="sm" class="self-end">Apply</Button>
  </Fieldset>
</Tile>
