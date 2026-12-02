<script lang="ts">
  import {
    durations,
    lines,
    radii,
    sizes,
    surfaces,
    text,
    tones,
    typeSteps,
    washes,
  } from "#lib/tokens.js";
</script>

{#snippet tile(title: string, note: string)}
  <header class="mb-3">
    <h2 class="font-ui-strong">{title}</h2>
    <p class="text-ui-sm text-ui-muted">{note}</p>
  </header>
{/snippet}

{#snippet swatch(name: string, on?: string)}
  <figure class="flex flex-col gap-1">
    <div
      class="flex h-14 items-end rounded-ui-control border-ui border-ui-line p-1.5 text-ui-xs"
      style:background-color="var(--ui-{name})"
      style:color={on ? `var(--ui-${on})` : undefined}
    >
      {#if on}Aa{/if}
    </div>
    <figcaption class="font-ui-mono text-ui-xs text-ui-muted">--ui-{name}</figcaption>
  </figure>
{/snippet}

{#snippet everything()}
  <section class="rounded-ui-surface border-ui border-ui-line bg-ui-surface p-4">
    {@render tile("Surfaces", "The canvas shows through the gutters between tiles.")}
    <div class="grid grid-cols-[repeat(auto-fill,minmax(9rem,1fr))] gap-3">
      {#each surfaces as name (name)}
        {@render swatch(name)}
      {/each}
    </div>
  </section>

  <section class="rounded-ui-surface border-ui border-ui-line bg-ui-surface p-4">
    {@render tile("Washes", "Translucent, so one token works on every surface. Shown on the tile.")}
    <div class="grid grid-cols-[repeat(auto-fill,minmax(9rem,1fr))] gap-3">
      {#each washes as name (name)}
        {@render swatch(name)}
      {/each}
    </div>
  </section>

  <section class="rounded-ui-surface border-ui border-ui-line bg-ui-surface p-4">
    {@render tile("Text", "Default, secondary, tertiary and disabled.")}
    <div class="grid gap-x-6 gap-y-1 sm:grid-cols-2">
      {#each text as name (name)}
        <p style:color="var(--ui-{name})">
          The quick brown fox jumps over the lazy dog
          <span class="font-ui-mono text-ui-xs">--ui-{name}</span>
        </p>
      {/each}
    </div>
  </section>

  <section class="rounded-ui-surface border-ui border-ui-line bg-ui-surface p-4">
    {@render tile(
      "Lines",
      "Hairlines for surfaces, a stronger line for controls, which has to stand out from the surface.",
    )}
    <div class="grid grid-cols-[repeat(auto-fill,minmax(11rem,1fr))] gap-3">
      {#each lines as name (name)}
        <figure class="flex flex-col gap-1">
          <div
            class="h-10 rounded-ui-control border-ui"
            style:border-color="var(--ui-{name})"
          ></div>
          <figcaption class="font-ui-mono text-ui-xs text-ui-muted">--ui-{name}</figcaption>
        </figure>
      {/each}
    </div>
  </section>

  <section class="rounded-ui-surface border-ui border-ui-line bg-ui-surface p-4">
    {@render tile(
      "Tones",
      "Each tone as a fill, hovered and pressed, as a soft background and as a border. The accent starts out as the neutral ink.",
    )}
    <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {#each tones as tone (tone)}
        <div class="flex flex-col gap-2 rounded-ui-control border-ui border-ui-line p-2">
          <div class="font-ui-medium capitalize">{tone}</div>
          <div class="grid grid-cols-3 gap-2 text-ui-xs">
            <div
              class="rounded-ui-control px-2 py-1.5"
              style:background-color="var(--ui-{tone})"
              style:color="var(--ui-on-{tone})"
            >
              Solid
            </div>
            <div
              class="rounded-ui-control px-2 py-1.5"
              style:background-color="var(--ui-{tone}-soft)"
              style:color="var(--ui-on-{tone}-soft)"
            >
              Soft
            </div>
            <div
              class="rounded-ui-control border-ui px-2 py-1.5"
              style:border-color="var(--ui-{tone}-line)"
            >
              Line
            </div>
          </div>
          <div class="grid grid-cols-3 gap-2 text-ui-xs">
            <div
              class="rounded-ui-control px-2 py-1.5"
              style:background-color="var(--ui-{tone}-hover)"
              style:color="var(--ui-on-{tone})"
            >
              Hover
            </div>
            <div
              class="rounded-ui-control px-2 py-1.5"
              style:background-color="var(--ui-{tone}-active)"
              style:color="var(--ui-on-{tone})"
            >
              Active
            </div>
          </div>
        </div>
      {/each}
    </div>
  </section>

  <section class="rounded-ui-surface border-ui border-ui-line bg-ui-surface p-4">
    {@render tile("Type", "Five steps, each with its own line height, and three weights.")}
    <div class="flex flex-col gap-1">
      {#each typeSteps as step (step)}
        <p
          style:font-size="var(--ui-font-size-{step})"
          style:line-height="var(--ui-line-height-{step})"
        >
          {step} — The quick brown fox jumps over the lazy dog
        </p>
      {/each}
    </div>
    <p class="mt-3 flex gap-4">
      <span class="font-ui-normal">Normal</span>
      <span class="font-ui-medium">Medium</span>
      <span class="font-ui-strong">Strong</span>
      <span class="font-ui-mono">Monospace 0123456789</span>
    </p>
  </section>

  <section class="rounded-ui-surface border-ui border-ui-line bg-ui-surface p-4">
    {@render tile(
      "Control sizes",
      "The first box has no size and follows density. The other three are fixed. Switch density above.",
    )}
    <div class="flex flex-wrap items-end gap-3">
      <div
        class="flex h-ui-control items-center gap-ui-control rounded-ui-control border-ui border-ui-line-control bg-ui-sunken px-ui-control text-ui-control"
      >
        <span class="size-ui-icon rounded-ui-pill bg-ui-muted"></span>
        from density
      </div>
      {#each sizes as size (size)}
        <div
          class="flex items-center rounded-ui-control border-ui border-ui-line-control bg-ui-sunken"
          style:height="var(--ui-control-height-{size})"
          style:padding-inline="var(--ui-control-padding-{size})"
          style:font-size="var(--ui-control-font-size-{size})"
          style:gap="var(--ui-control-gap)"
        >
          <span
            class="rounded-ui-pill bg-ui-muted"
            style:width="var(--ui-control-icon-{size})"
            style:height="var(--ui-control-icon-{size})"
          ></span>
          {size}
        </div>
      {/each}
      <div
        class="flex h-ui-control-floating items-end rounded-ui-control border-ui border-ui-line-control bg-ui-sunken px-ui-control pb-1 text-ui-control"
      >
        floating label height
      </div>
    </div>
    <div
      class="mt-3 flex max-w-xs flex-col rounded-ui-popup border-ui border-ui-line bg-ui-raised p-1"
    >
      <div class="flex min-h-ui-item items-center rounded-ui-control px-ui-item">A list row</div>
      <div class="flex min-h-ui-item items-center rounded-ui-control bg-ui-hover px-ui-item">
        Hovered
      </div>
      <div class="flex min-h-ui-item items-center rounded-ui-control bg-ui-selected px-ui-item">
        Selected
      </div>
    </div>
  </section>

  <section class="rounded-ui-surface border-ui border-ui-line bg-ui-surface p-4">
    {@render tile("Shape, elevation and focus", "Radii, the two shadows, and the focus ring.")}
    <div class="flex flex-wrap items-center gap-4">
      {#each radii as radius (radius)}
        <figure class="flex flex-col items-center gap-1">
          <div
            class="size-14 border-ui border-ui-line-control bg-ui-sunken"
            style:border-radius="var(--ui-radius-{radius})"
          ></div>
          <figcaption class="font-ui-mono text-ui-xs text-ui-muted">{radius}</figcaption>
        </figure>
      {/each}
      <div
        class="rounded-ui-popup border-ui border-ui-line bg-ui-raised p-ui-popup shadow-ui-popup"
      >
        Popup shadow
      </div>
      <div
        class="rounded-ui-popup border-ui border-ui-line bg-ui-raised p-ui-modal shadow-ui-modal"
      >
        Modal shadow
      </div>
      <div
        class="rounded-ui-control border-ui border-ui-line-control px-3 py-1.5 outline-ui-focus"
        style:outline-style="solid"
        style:outline-width="var(--ui-focus-width)"
        style:outline-offset="var(--ui-focus-offset)"
      >
        Focus ring
      </div>
    </div>
  </section>

  <section class="rounded-ui-surface border-ui border-ui-line bg-ui-surface p-4">
    {@render tile("Motion", "Hover a box. With reduced motion requested, nothing moves.")}
    <div class="flex flex-wrap gap-3">
      {#each durations as duration (duration)}
        <div
          class="rounded-ui-control border-ui border-ui-line-control px-3 py-1.5 transition-transform ease-ui-out hover:translate-x-3"
          style:transition-duration="var(--ui-duration-{duration})"
        >
          {duration}
        </div>
      {/each}
    </div>
  </section>
{/snippet}

<h1 class="sr-only">Tokens</h1>

{@render everything()}

<section class="rounded-ui-surface border-ui border-ui-line bg-ui-surface p-4">
  {@render tile(
    "A themed region",
    "One attribute on an element flips everything inside it, whatever the page's theme is.",
  )}
  <div class="grid gap-3 sm:grid-cols-2">
    {#each ["light", "dark"] as theme (theme)}
      <div data-theme={theme} class="rounded-ui-surface bg-ui-canvas p-ui-gutter">
        <div class="rounded-ui-surface border-ui border-ui-line bg-ui-surface p-3">
          <div class="font-ui-medium">data-theme="{theme}"</div>
          <p class="text-ui-sm text-ui-muted">Muted text on a surface, on a canvas.</p>
          <div class="mt-2 flex gap-2 text-ui-xs">
            <span class="rounded-ui-control bg-ui-accent px-2 py-1 text-ui-on-accent">Accent</span>
            <span class="rounded-ui-control bg-ui-critical-soft px-2 py-1 text-ui-on-critical-soft">
              Critical
            </span>
            <span class="rounded-ui-control border-ui border-ui-line-control px-2 py-1">
              Control line
            </span>
          </div>
        </div>
      </div>
    {/each}
  </div>
</section>

<section class="rounded-ui-surface border-ui border-ui-line bg-ui-surface p-4">
  {@render tile(
    "A rebranded region",
    "Seven accent tokens and a radius, set on one element. Nothing else changed.",
  )}
  <div
    class="flex flex-wrap items-center gap-3"
    style="
      --ui-accent: oklch(55% 0.2 262);
      --ui-accent-hover: oklch(49% 0.21 262);
      --ui-accent-active: oklch(43% 0.19 262);
      --ui-on-accent: oklch(98% 0.01 262);
      --ui-accent-soft: oklch(93% 0.04 262);
      --ui-on-accent-soft: oklch(40% 0.17 262);
      --ui-accent-line: oklch(55% 0.2 262);
      --ui-radius-control: 9999px;
    "
  >
    <span
      class="rounded-ui-control bg-ui-accent px-3 py-1.5 text-ui-on-accent hover:bg-ui-accent-hover active:bg-ui-accent-active"
    >
      Accent
    </span>
    <span class="rounded-ui-control bg-ui-accent-soft px-3 py-1.5 text-ui-on-accent-soft">
      Accent soft
    </span>
    <span class="rounded-ui-control border-ui border-ui-accent-line px-3 py-1.5">Accent line</span>
  </div>
</section>

<section class="@container rounded-ui-surface border-ui border-ui-line bg-ui-surface p-4">
  {@render tile(
    "The compact breakpoint",
    "One width, used for the viewport and for containers. Resize the window.",
  )}
  <p class="max-ui-compact:hidden">This viewport is wider than the compact breakpoint.</p>
  <p class="ui-compact:hidden">This viewport is compact: popups will open as sheets.</p>
  <p class="text-ui-sm text-ui-muted @max-ui-compact:hidden">And so is this tile's container.</p>
  <p class="text-ui-sm text-ui-muted @ui-compact:hidden">This tile's container is compact.</p>
</section>
