<script lang="ts">
  import { Button, type ButtonTone, type ButtonVariant, type Size, Tile } from "@privaty/ui";
  import Plus from "@lucide/svelte/icons/plus";
  import Trash from "@lucide/svelte/icons/trash-2";
  import ArrowRight from "@lucide/svelte/icons/arrow-right";
  import ConfigRegion from "#lib/ConfigRegion.svelte";

  const variants: ButtonVariant[] = ["primary", "secondary", "ghost", "text"];
  const tones: ButtonTone[] = ["neutral", "critical"];
  const sizes: Size[] = ["sm", "md", "lg"];

  let loading = $state(true);
  let saved = $state(0);
  let submitted = $state(0);

  function wait(milliseconds: number): Promise<void> {
    return new Promise((resolve) => {
      setTimeout(resolve, milliseconds);
    });
  }

  async function save(): Promise<void> {
    await wait(1500);
    saved += 1;
  }
</script>

<h1 class="sr-only">Button</h1>

<Tile title="Variants and tones" description="Four levels of emphasis, each in two tones.">
  <div class="grid gap-3">
    {#each tones as tone (tone)}
      <div class="flex flex-wrap items-center gap-3">
        {#each variants as variant (variant)}
          <Button {variant} {tone}>{variant}</Button>
          <Button {variant} {tone} icon={tone === "critical" ? Trash : Plus}>With icon</Button>
          <Button {variant} {tone} disabled>Disabled</Button>
        {/each}
      </div>
    {/each}
  </div>
</Tile>

<Tile title="Sizes" description="Without a size a button follows density. With one it stays put.">
  <div class="flex flex-wrap items-center gap-3">
    <Button>From density</Button>
    {#each sizes as size (size)}
      <Button {size} icon={Plus}>{size}</Button>
      <Button {size} variant="primary" trailingIcon={ArrowRight}>{size}</Button>
    {/each}
  </div>
</Tile>

<Tile
  title="Loading"
  description="A loading button keeps its width and its focus, and ignores presses. A handler that returns a promise makes the button busy until it settles; the spinner shows only if that takes a moment."
>
  <div class="flex flex-wrap items-center gap-3">
    <Button variant="primary" {loading}>Save changes</Button>
    <Button icon={Plus} {loading}>Add supplier</Button>
    <Button variant="ghost" onclick={() => (loading = !loading)}>Toggle loading</Button>
    <Button variant="primary" onclick={save}>Save (1.5 s)</Button>
    <Button onclick={() => wait(50)}>Fast action (50 ms)</Button>
    <span class="text-ui-sm text-ui-muted">Saved {saved} times</span>
  </div>
</Tile>

<Tile title="In a form" description="A button submits only when asked to.">
  <form
    class="flex flex-wrap items-center gap-3"
    onsubmit={(event) => {
      event.preventDefault();
      submitted += 1;
    }}
  >
    <Button>Does not submit</Button>
    <Button type="submit" variant="primary">Submit</Button>
    <Button type="submit" variant="primary" loading>Submit while loading</Button>
    <span class="text-ui-sm text-ui-muted">Submitted {submitted} times</span>
  </form>
</Tile>

<Tile
  title="In running text"
  description="The text variant is inline: it takes its size from the text around it and wraps with it."
>
  <p class="max-w-prose">
    Nothing was imported. You can <Button variant="text">try again</Button> or
    <Button variant="text" tone="critical">discard the file</Button> and start over.
  </p>
</Tile>

<Tile
  title="A project's own"
  description="This region's config adds a variant, restyles one, and sets defaults. Class on an instance still wins."
>
  <ConfigRegion
    config={{
      defaults: { Button: { size: "sm", variant: "ghost" } },
      recipes: {
        button: {
          variants: {
            quiet: "text-ui-muted not-disabled:hover:text-ui-text not-disabled:hover:bg-ui-hover",
            primary: "rounded-ui-pill",
          },
        },
      },
    }}
  >
    <div class="flex flex-wrap items-center gap-3">
      <Button>Default from config</Button>
      <Button variant="quiet">A quiet variant</Button>
      <Button variant="primary">Restyled primary</Button>
      <Button variant="primary" class="rounded-none bg-ui-positive">Instance class wins</Button>
    </div>
  </ConfigRegion>
</Tile>
