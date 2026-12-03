<script lang="ts">
  import { Button, type LabelPlacement, type Size, TextInput, Tile } from "@privaty/ui";
  import Mail from "@lucide/svelte/icons/mail";
  import User from "@lucide/svelte/icons/user";

  const placements: LabelPlacement[] = ["top", "start", "end", "floating", "hidden"];
  const sizes: Size[] = ["sm", "md", "lg"];

  let name = $state("");
  let email = $state("ada@example.com");
  let title = $state("Quarterly report");
  let code = $state("A value that was already too long");
  let username = $state("");
  let events = $state<string[]>([]);
  let taken = $state<string>();
  let submitted = $state("");

  function log(line: string): void {
    events = [line, ...events].slice(0, 6);
  }

  function submit(event: SubmitEvent & { currentTarget: HTMLFormElement }): void {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    submitted = JSON.stringify(Object.fromEntries(data));
  }
</script>

<h1 class="sr-only">TextInput</h1>

<Tile
  title="Floating labels"
  description="The label rests in the text's place while the input is empty and focus is elsewhere, and is small at the top of the box otherwise. The box is taller, by the same amount on every control."
>
  <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
    <TextInput label="Full name" labelPlacement="floating" bind:value={name} />
    <TextInput label="Work email" labelPlacement="floating" type="email" bind:value={email} />
    <TextInput label="Company" labelPlacement="floating" placeholder="As on the invoice" />
    <TextInput label="Contact" labelPlacement="floating" icon={User} />
    <TextInput label="Email" labelPlacement="floating" icon={Mail} value="ada@example.com" />
    <TextInput label="Website" labelPlacement="floating" type="url" placeholder="example.com">
      {#snippet leading()}https://{/snippet}
    </TextInput>
    <TextInput label="VAT number" labelPlacement="floating" required />
    <TextInput
      label="Title"
      labelPlacement="floating"
      bind:value={title}
      maxlength={40}
      counter
      clearable
    />
    <TextInput
      label="Postal code"
      labelPlacement="floating"
      value="12"
      error="A postal code has four digits"
      description="Where the invoice is sent"
    />
    <TextInput label="Customer number" labelPlacement="floating" value="10482" readonly />
    <TextInput label="Disabled, empty" labelPlacement="floating" disabled />
    <TextInput label="Disabled" labelPlacement="floating" value="Not for now" disabled />
  </div>
  <div class="mt-4 grid items-start gap-4 sm:grid-cols-3">
    {#each sizes as size (size)}
      <TextInput
        label="Size {size}"
        labelPlacement="floating"
        {size}
        icon={User}
        clearable
        value="Ada"
      />
    {/each}
  </div>
</Tile>

<Tile
  title="Label placement"
  description="Every placement, on the same field. With start, the label column takes --ui-field-label-width."
>
  <div class="grid gap-4 [--ui-field-label-width:7rem]">
    {#each placements as labelPlacement (labelPlacement)}
      <TextInput
        label="Full name"
        {labelPlacement}
        placeholder="placement: {labelPlacement}"
        description="As it appears on your card"
        required
      />
    {/each}
  </div>
</Tile>

<Tile
  title="Types of text"
  description="The type chooses the on-screen keyboard. None of them is a type the browser validates."
>
  <div class="grid gap-4 sm:grid-cols-2">
    <TextInput label="Text" />
    <TextInput label="Email" type="email" autocomplete="email" />
    <TextInput label="URL" type="url" />
    <TextInput label="Phone" type="tel" autocomplete="tel" />
  </div>
</Tile>

<Tile
  title="Icon, leading and trailing"
  description="Pressing content that is not interactive focuses the input. Long text scrolls inside the box."
>
  <div class="grid gap-4 sm:grid-cols-2">
    <TextInput label="Contact" icon={User} placeholder="Name" />
    <TextInput label="Website" type="url">
      {#snippet leading()}https://{/snippet}
    </TextInput>
    <TextInput label="Amount" inputmode="decimal">
      {#snippet trailing()}DKK{/snippet}
    </TextInput>
    <TextInput
      label="Subdomain"
      value="a-rather-long-subdomain-that-does-not-fit-the-box"
      clearable
    >
      {#snippet trailing()}.example.com{/snippet}
    </TextInput>
  </div>
</Tile>

<Tile
  title="Clear button, limit and counter"
  description="The clear button is not a tab stop. Typing and pasting stop at the limit; text that is already too long can only be shortened."
>
  <div class="grid gap-4 sm:grid-cols-2">
    <TextInput label="Title" bind:value={title} maxlength={40} counter clearable />
    <TextInput label="Notes" counter placeholder="A count with no limit" />
    <TextInput
      label="Code"
      bind:value={code}
      maxlength={12}
      counter
      error="At most 12 characters"
    />
    <TextInput label="Search term" value="Clear me" clearable />
  </div>
</Tile>

<Tile title="States" description="Disabled, read-only, invalid, and with a description.">
  <div class="grid gap-4 sm:grid-cols-2">
    <TextInput label="Disabled" value="Not for now" disabled />
    <TextInput label="Read-only" value="10482" readonly clearable />
    <TextInput label="Postal code" value="12" error="A postal code has four digits" />
    <TextInput
      label="Password hint"
      value="x"
      error={["At least 8 characters", "At least one number"]}
      description="Shown to you if you forget it"
    />
    <TextInput label="Required" required />
    <TextInput label="With a description" description="We only use it for invoices" />
  </div>
</Tile>

<Tile
  title="Sizes"
  description="An input and a button of the same size are the same height. Without a size, both take the density."
>
  <div class="grid gap-3">
    {#each sizes as size (size)}
      <div class="flex items-end gap-2">
        <TextInput
          label="Size {size}"
          labelPlacement="hidden"
          placeholder="Size {size}"
          {size}
          class="flex-1"
        />
        <Button {size}>Save</Button>
      </div>
    {/each}
    <div class="flex items-end gap-2">
      <TextInput
        label="No size"
        labelPlacement="hidden"
        placeholder="From the density"
        class="flex-1"
      />
      <Button>Save</Button>
    </div>
  </div>
</Tile>

<Tile
  title="Change and commit"
  description="onvaluechange fires on every edit. onvaluecommit fires on Enter and on blur, and only when the text differs from the last one it reported."
>
  <div class="grid gap-3">
    <TextInput
      label="Username"
      bind:value={username}
      clearable
      error={taken}
      onvaluechange={(value, { reason }) => {
        log(`change: "${value}" (${reason})`);
      }}
      onvaluecommit={(value, { reason }) => {
        log(`commit: "${value}" (${reason})`);
        taken = value === "ada" ? "That username is taken" : undefined;
      }}
      description={'Try "ada": the error is announced when it appears.'}
    />
    <ol class="grid gap-0.5 text-ui-sm text-ui-muted">
      {#each events as line, index (index)}
        <li>{line}</li>
      {:else}
        <li>Nothing yet.</li>
      {/each}
    </ol>
  </div>
</Tile>

<Tile
  title="In a form"
  description="The input carries the name. Reset returns it to defaultValue, or to the text it mounted with. Enter submits."
>
  <form class="grid gap-4" onsubmit={submit}>
    <div class="grid gap-4 sm:grid-cols-2">
      <TextInput label="Name" name="name" value="Ada Lovelace" autocomplete="name" />
      <TextInput
        label="City"
        name="city"
        defaultValue="Copenhagen"
        description="Resets to Copenhagen"
      />
      <TextInput label="Read-only" name="customer" value="10482" readonly />
      <TextInput label="Disabled" name="skipped" value="Not submitted" disabled />
    </div>
    <div class="flex items-center gap-2">
      <Button type="submit" variant="primary">Submit</Button>
      <Button type="reset">Reset</Button>
      <span class="text-ui-sm text-ui-muted">{submitted}</span>
    </div>
  </form>
</Tile>
