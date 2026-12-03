<script lang="ts">
  import { Button, PasswordInput, type Size, Tile } from "@privaty/ui";
  import KeyRound from "@lucide/svelte/icons/key-round";

  const sizes: Size[] = ["sm", "md", "lg"];

  let password = $state("");
  let revealed = $state(false);
  let next = $state("");
  let submitted = $state("");

  function submit(event: SubmitEvent & { currentTarget: HTMLFormElement }): void {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    submitted = JSON.stringify(Object.keys(data));
  }
</script>

<h1 class="sr-only">PasswordInput</h1>

<Tile
  title="Masked, with a toggle"
  description="The toggle shows what was typed. Pressing it with the pointer leaves focus in the input, and the cursor where it was. It is a tab stop, since nothing on the input itself reveals the text."
>
  <div class="grid gap-4 sm:grid-cols-2">
    <PasswordInput
      label="Password"
      bind:value={password}
      bind:revealed
      autocomplete="current-password"
    />
    <div class="grid content-start gap-2 text-ui-sm text-ui-muted">
      <p>revealed: {revealed}</p>
      <div>
        <Button size="sm" onclick={() => (revealed = !revealed)}>Toggle from outside</Button>
      </div>
    </div>
    <PasswordInput
      label="New password"
      bind:value={next}
      autocomplete="new-password"
      description="At least 12 characters"
      error={next !== "" && next.length < 12 ? "Too short" : undefined}
    />
    <PasswordInput label="API key" value="sk-live-0000" autocomplete="off" revealable={false} />
  </div>
</Tile>

<Tile title="Icon and leading" description="The end of the box belongs to the toggle.">
  <div class="grid gap-4 sm:grid-cols-2">
    <PasswordInput label="Password" icon={KeyRound} autocomplete="current-password" />
    <PasswordInput label="Token" autocomplete="off">
      {#snippet leading()}Bearer{/snippet}
    </PasswordInput>
  </div>
</Tile>

<Tile
  title="Label placement"
  description="With floating, an autofilled password floats the label with no script."
>
  <div class="grid gap-4 [--ui-field-label-width:7rem] sm:grid-cols-2">
    <PasswordInput label="Password" labelPlacement="top" autocomplete="current-password" />
    <PasswordInput label="Password" labelPlacement="start" autocomplete="current-password" />
    <PasswordInput label="Password" labelPlacement="end" autocomplete="current-password" />
    <PasswordInput label="Password" labelPlacement="floating" autocomplete="current-password" />
    <PasswordInput
      label="Password"
      labelPlacement="floating"
      icon={KeyRound}
      value="correct horse"
      autocomplete="current-password"
    />
    <PasswordInput
      label="Password"
      labelPlacement="hidden"
      placeholder="Hidden label"
      autocomplete="current-password"
    />
  </div>
</Tile>

<Tile title="States" description="Disabled disables the toggle too. Read-only keeps it working.">
  <div class="grid gap-4 sm:grid-cols-2">
    <PasswordInput label="Disabled" value="secret" disabled autocomplete="off" />
    <PasswordInput label="Read-only" value="secret" readonly autocomplete="off" />
    <PasswordInput
      label="Invalid"
      value="x"
      error="Wrong password"
      autocomplete="current-password"
    />
    <PasswordInput label="At most 8" maxlength={8} autocomplete="new-password" />
  </div>
</Tile>

<Tile title="Sizes" description="The same height as a text input and a button of that size.">
  <div class="grid gap-3">
    {#each sizes as size (size)}
      <div class="flex items-end gap-2">
        <PasswordInput
          label="Size {size}"
          labelPlacement="hidden"
          placeholder="Size {size}"
          {size}
          autocomplete="off"
          class="flex-1"
        />
        <Button {size}>Sign in</Button>
      </div>
    {/each}
  </div>
</Tile>

<Tile
  title="In a form"
  description="A password that is shown is masked again when the form is submitted or reset."
>
  <form class="grid gap-3 sm:max-w-sm" onsubmit={submit}>
    <PasswordInput label="Password" name="password" autocomplete="current-password" required />
    <div class="flex gap-2">
      <Button type="submit" variant="primary">Sign in</Button>
      <Button type="reset">Reset</Button>
    </div>
    <p class="text-ui-sm text-ui-muted">Submitted fields: {submitted || "nothing yet"}</p>
  </form>
</Tile>
