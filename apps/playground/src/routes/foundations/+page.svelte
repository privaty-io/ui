<script lang="ts">
  import {
    Button,
    Checkbox,
    defaultUiConfig,
    getUiConfig,
    Icon,
    IconButton,
    type IconName,
    Select,
    type Size,
    TextInput,
    theme,
    VisuallyHidden,
  } from "@privaty/ui";
  import Heart from "@lucide/svelte/icons/heart";
  import Plus from "@lucide/svelte/icons/plus";
  import ConfigRegion from "#lib/ConfigRegion.svelte";

  const config = getUiConfig();
  const names = Object.keys(defaultUiConfig.icons) as IconName[];

  // What the browser knows and the server does not: shown only once the page runs.
  let mounted = $state(false);
  $effect(() => {
    mounted = true;
  });
</script>

{#snippet tile(title: string, note: string)}
  <header class="mb-3">
    <h2 class="font-ui-strong">{title}</h2>
    <p class="text-ui-sm text-ui-muted">{note}</p>
  </header>
{/snippet}

<h1 class="sr-only">Foundations</h1>

<section class="rounded-ui-surface border-ui border-ui-line bg-ui-surface p-4">
  {@render tile(
    "Icons by name",
    "Every icon the library draws by itself. A project replaces one by name in config.",
  )}
  <ul class="grid grid-cols-[repeat(auto-fill,minmax(8rem,1fr))] gap-3">
    {#each names as name (name)}
      <li class="flex items-center gap-2 text-ui-sm">
        <Icon icon={name} />
        <span class="font-ui-mono text-ui-xs text-ui-muted">{name}</span>
      </li>
    {/each}
  </ul>
</section>

<section class="rounded-ui-surface border-ui border-ui-line bg-ui-surface p-4">
  {@render tile(
    "Icon sizes",
    "Without a size an icon follows density: switch it above. With one it stays put.",
  )}
  <div class="flex flex-wrap items-center gap-6">
    <span class="flex items-center gap-2"><Icon icon="calendar" /> from density</span>
    <span class="flex items-center gap-2"><Icon icon="calendar" size="sm" /> sm</span>
    <span class="flex items-center gap-2"><Icon icon="calendar" size="md" /> md</span>
    <span class="flex items-center gap-2"><Icon icon="calendar" size="lg" /> lg</span>
    <span class="flex items-center gap-2 text-ui-critical">
      <Icon icon="critical" label="Error" /> takes the text color, and has a name
    </span>
    <span class="flex items-center gap-2">
      <Icon icon={Heart} style="--ui-icon-stroke: 1" /> any component, thinner stroke
    </span>
  </div>
</section>

{#snippet controls(size: Size | undefined)}
  <div class="flex flex-wrap items-center gap-2">
    <Button {size}>Save</Button>
    <IconButton icon={Plus} label="Add" {size} />
    <TextInput label="Name" labelPlacement="hidden" placeholder="Name" class="w-40" {size} />
    <Select
      label="Plan"
      labelPlacement="hidden"
      options={["Free", "Team"]}
      value="Free"
      class="w-40"
      {size}
    />
    <Checkbox label="Remember" {size} />
  </div>
{/snippet}

<section class="rounded-ui-surface border-ui border-ui-line bg-ui-surface p-4">
  {@render tile(
    "Density of a region",
    "An attribute on any element, and no script. A compact region is the size sm; a size that is given stays as it is.",
  )}
  <div class="grid gap-4" data-test="density">
    <div data-case="comfortable" data-ui-density="comfortable">
      <p class="mb-1 text-ui-sm text-ui-muted">comfortable</p>
      {@render controls(undefined)}
    </div>
    <div data-case="compact" data-ui-density="compact">
      <p class="mb-1 text-ui-sm text-ui-muted">compact</p>
      {@render controls(undefined)}
    </div>
    <div data-case="sm" data-ui-density="comfortable">
      <p class="mb-1 text-ui-sm text-ui-muted">comfortable, with size sm</p>
      {@render controls("sm")}
    </div>
    <div data-case="lg" data-ui-density="compact">
      <p class="mb-1 text-ui-sm text-ui-muted">compact, with size lg</p>
      {@render controls("lg")}
    </div>
  </div>
</section>

<section class="rounded-ui-surface border-ui border-ui-line bg-ui-surface p-4">
  {@render tile(
    "Config for a region",
    "The second row sits in a region with config of its own: two icons replaced, the icon recipe restyled, one label changed.",
  )}
  <div class="grid gap-3 sm:grid-cols-2">
    <div class="flex items-center gap-3 rounded-ui-control border-ui border-ui-line p-3">
      <Icon icon="close" />
      <Icon icon="search" />
      <Icon icon="check" />
      <span class="text-ui-sm text-ui-muted">labels.sheet.close: {config.labels.sheet.close}</span>
    </div>
    <ConfigRegion
      config={{
        icons: { close: Heart, search: defaultUiConfig.icons.calendar },
        labels: { sheet: { close: "Luk" } },
        recipes: { icon: { base: "text-ui-info size-6" } },
      }}
    >
      <div class="flex items-center gap-3 rounded-ui-control border-ui border-ui-line p-3">
        <Icon icon="close" />
        <Icon icon="search" />
        <Icon icon="check" class="text-ui-positive" />
        <!-- A snippet reads the config of the place it is written in, not of where it renders. -->
        <span class="text-ui-sm text-ui-muted">the last icon has a class of its own</span>
      </div>
    </ConfigRegion>
  </div>
</section>

<section class="rounded-ui-surface border-ui border-ui-line bg-ui-surface p-4">
  {@render tile(
    "Hidden text",
    "The link below reads “Annual report (PDF, 2 MB)” to a screen reader. Nothing of the addition shows or takes room.",
  )}
  <a class="underline" href="/tokens">
    Annual report
    <VisuallyHidden>(PDF, 2 MB)</VisuallyHidden>
  </a>
</section>

<section class="rounded-ui-surface border-ui border-ui-line bg-ui-surface p-4">
  {@render tile(
    "Theme switching",
    "The preference is stored in a cookie, the server stamps it on the page, and a switch lands as one change.",
  )}
  <div class="flex flex-wrap items-center gap-2">
    {#each theme.preferences as preference (preference)}
      <button
        type="button"
        class="h-ui-control rounded-ui-control border-ui border-ui-line-control px-ui-control text-ui-control capitalize hover:bg-ui-hover active:bg-ui-active"
        onclick={() => (theme.preference = preference)}
      >
        {preference}
      </button>
    {/each}
    {#if mounted}
      <span class="text-ui-sm text-ui-muted">
        preference: {theme.preference} · resolved: {theme.resolved}
      </span>
    {/if}
  </div>
</section>
