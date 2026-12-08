<script lang="ts">
  import "../testing/tailwind.fixture.css";
  import { Link, TextInput } from "@privaty/ui";
  import CenteredPage from "./centered-page.svelte";
  import type { CenteredPagePage } from "./centered-page.fixture.js";

  const {
    box = "h-[30rem] w-[50rem]",
    title,
    description,
    label,
    size,
    footer = false,
    lines = 2,
    field = false,
    style,
  }: CenteredPagePage = $props();
</script>

{#snippet below()}No account? <Link href="/sign-up" data-test="sign-up">Create one</Link>{/snippet}

<div class={box} {style} data-test="box">
  <CenteredPage
    {title}
    {description}
    {size}
    aria-label={label}
    footer={footer ? below : undefined}
    data-mark="kept"
  >
    {#each { length: lines }, index (index)}
      <p class="h-10">Line {index + 1}</p>
    {/each}
    {#if field}<TextInput label="Email" data-test="email" />{/if}
  </CenteredPage>
</div>
