<!-- A page that binds a pagination's page and page size, in a box of a width of the test's
     choosing, with a button to compare its height with. The box is a grid: an item of one is
     as wide as its content at the least, unless it says otherwise. -->
<script lang="ts">
  import { untrack } from "svelte";
  import Button from "../button/button.svelte";
  import type { PageProps } from "./pagination.fixture.js";
  import Pagination from "./pagination.svelte";

  let { pagination, initial, initialSize, width, probe = false }: PageProps = $props();

  let page = $state(untrack(() => initial));
  let pageSize = $state(untrack(() => initialSize));

  export function bound(): { page: number | undefined; pageSize: number | undefined } {
    return { page, pageSize };
  }

  export function set(next: number): void {
    page = next;
  }
</script>

<div data-test="box" class="grid justify-items-start" style:width>
  <Pagination {...pagination} bind:page bind:pageSize />
  {#if probe}<Button size={pagination?.size} data-test="probe">Probe</Button>{/if}
</div>
