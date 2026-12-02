<script lang="ts">
  import { type ButtonVariant, Link, type Size, Tile } from "@privaty/ui";
  import Plus from "@lucide/svelte/icons/plus";
  import House from "@lucide/svelte/icons/house";

  const variants: ButtonVariant[] = ["primary", "secondary", "ghost", "text"];
  const sizes: Size[] = ["sm", "md", "lg"];
</script>

<h1 class="sr-only">Link</h1>

<Tile
  title="In running text"
  description="The default: inline, underlined, wrapping with the text."
>
  <p class="max-w-prose">
    Read the <Link href="/button">import guide</Link> first, or see the
    <Link href="https://example.com/terms" external>terms of service</Link>. A
    <Link href="/button" tone="critical">destructive destination</Link> takes the critical tone, and a
    <Link href="/button" disabled>link the user may not open</Link> is dimmed and cannot be followed.
  </p>
</Tile>

<Tile
  title="Looking like a button"
  description="Same recipe as Button, so the two cannot drift apart."
>
  <div class="grid gap-3">
    <div class="flex flex-wrap items-center gap-3">
      {#each variants as variant (variant)}
        <Link href="/button" {variant}>{variant}</Link>
        <Link href="/button" {variant} icon={Plus}>With icon</Link>
        <Link href="/button" {variant} disabled>Disabled</Link>
      {/each}
    </div>
    <div class="flex flex-wrap items-center gap-3">
      {#each sizes as size (size)}
        <Link href="/button" variant="secondary" {size}>{size}</Link>
        <Link href="https://example.com" variant="secondary" {size} external>External</Link>
        <Link href="/" variant="secondary" {size} icon={House} aria-label="Home" />
      {/each}
    </div>
  </div>
</Tile>

<Tile title="The current page" description="Marked with aria-current; the recipe styles it.">
  <div class="flex flex-wrap items-center gap-3">
    <Link href="/link" variant="ghost" aria-current="page">Orders</Link>
    <Link href="/button" variant="ghost">Suppliers</Link>
    <span class="text-ui-muted">·</span>
    <Link href="/link" aria-current="page">Orders</Link>
    <Link href="/button">Suppliers</Link>
  </div>
</Tile>
