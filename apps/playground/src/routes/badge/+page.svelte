<script lang="ts">
  import { Badge, type BadgeTone, type BadgeVariant, type Size, Tile } from "@privaty/ui";
  import CircleAlert from "@lucide/svelte/icons/circle-alert";

  const tones: BadgeTone[] = ["neutral", "accent", "info", "positive", "warning", "critical"];
  const variants: BadgeVariant[] = ["soft", "solid", "outline", "dot"];
  const sizes: Size[] = ["sm", "md", "lg"];
</script>

<h1 class="sr-only">Badge</h1>

<Tile
  title="Tones and variants"
  description="A tone assigns the colors and a variant uses them, so every tone works with every variant."
>
  <div class="grid gap-3">
    {#each variants as variant (variant)}
      <div class="flex flex-wrap items-center gap-3">
        <span class="w-16 text-ui-sm text-ui-muted">{variant}</span>
        {#each tones as tone (tone)}
          <Badge {tone} {variant}>{tone}</Badge>
        {/each}
      </div>
    {/each}
  </div>
</Tile>

<Tile title="Sizes and icons" description="A badge does not follow density.">
  <div class="flex flex-wrap items-center gap-3">
    {#each sizes as size (size)}
      <Badge {size}>{size}</Badge>
      <Badge {size} tone="critical" variant="solid" icon={CircleAlert}>Overdue</Badge>
      <Badge {size} tone="positive" variant="dot">Online</Badge>
    {/each}
  </div>
</Tile>

<Tile title="In text" description="Sits on the baseline of the text around it.">
  <p>Order 1042 <Badge tone="positive">Paid</Badge> was shipped on Tuesday.</p>
  <h2 class="mt-2 text-ui-xl font-ui-strong">
    Open orders <Badge>12</Badge>
    <Badge tone="warning" variant="dot">Syncing</Badge>
  </h2>
</Tile>

<Tile
  title="Its own color"
  description="The --ui-badge-* tokens on one instance, and the pill back."
>
  <Badge
    style="--ui-badge-soft: oklch(92% 0.05 300); --ui-badge-on-soft: oklch(35% 0.15 300); --ui-badge-radius: var(--ui-radius-pill)"
  >
    Custom
  </Badge>
</Tile>
