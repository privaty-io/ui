<!-- A TagsInput bound to state of the page it is on, with something to tab to on either side
     and something that takes no focus to press. -->
<script lang="ts">
  import type { PageProps } from "./tags-input.fixture.js";
  import TagsInput from "./tags-input.svelte";

  const { tags = {}, initial }: PageProps = $props();

  // svelte-ignore state_referenced_locally
  let value = $state(initial);

  export function set(next: string[] | undefined): void {
    value = next;
  }
</script>

<div style:--ui-duration-fast="0s" style:--ui-duration-normal="0s" style:--ui-duration-slow="0s">
  <button type="button" data-test="before">Before</button>
  <TagsInput label="Keywords" {...tags} bind:value />
  <button type="button" data-test="after">After</button>
  <p data-test="outside">Nothing to focus</p>
</div>
<output data-test="value">{JSON.stringify(value) ?? "undefined"}</output>
