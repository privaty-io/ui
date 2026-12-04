<!-- A Menu on a page with something before and after it, bound to state of that page. -->
<script lang="ts">
  import MenuCheckboxItem from "./menu-checkbox-item.svelte";
  import MenuItem from "./menu-item.svelte";
  import MenuRadioGroup from "./menu-radio-group.svelte";
  import MenuRadioItem from "./menu-radio-item.svelte";
  import MenuSeparator from "./menu-separator.svelte";
  import MenuSubmenu from "./menu-submenu.svelte";
  import Menu from "./menu.svelte";
  import type { PageProps } from "./menu.fixture.js";

  const {
    menu = {},
    kind = "actions",
    extra = false,
    onrun,
    onchecked,
    onchosen,
    onsub,
    bare = false,
  }: PageProps = $props();

  let open = $state(false);
  let checked = $state(false);
  let value = $state<string | null>("name");

  export function set(next: boolean): void {
    open = next;
  }

  function run(name: string): () => void {
    return () => {
      onrun?.(name);
    };
  }
</script>

{#snippet button({ props }: { props: object })}
  <button type="button" {...props} data-test="trigger">Actions</button>
{/snippet}

<div
  class="p-4"
  style:--ui-duration-fast="0s"
  style:--ui-duration-normal="0s"
  style:--ui-duration-slow="0s"
>
  <button type="button" data-test="before">Before</button>
  <Menu bind:open trigger={bare ? undefined : button} {...menu}>
    {#if kind === "actions"}
      <MenuItem shortcut="F2" onclick={run("rename")}>Rename</MenuItem>
      {#if extra}<MenuItem onclick={run("extra")}>Extra</MenuItem>{/if}
      <MenuItem disabled onclick={run("share")}>Share</MenuItem>
      <MenuItem onclick={run("duplicate")}>Duplicate</MenuItem>
      <MenuItem tone="critical" closeOnSelect={false} onclick={run("delete")}>Delete</MenuItem>
    {:else if kind === "kinds"}
      <MenuItem href="#docs" description="Opens the guide" onclick={run("docs")}>Docs</MenuItem>
      <MenuItem href="#offline" disabled>Offline</MenuItem>
      <MenuCheckboxItem bind:checked oncheckedchange={onchecked}>Wrap</MenuCheckboxItem>
      <MenuSeparator />
      <MenuRadioGroup label="Sort by" bind:value onvaluechange={onchosen}>
        <MenuRadioItem value="name">Name</MenuRadioItem>
        <MenuRadioItem value="date">Date</MenuRadioItem>
      </MenuRadioGroup>
    {:else if kind === "nested"}
      <MenuItem onclick={run("new")}>New</MenuItem>
      <MenuSubmenu label="Share" onopenchange={onsub}>
        <MenuItem onclick={run("link")}>Copy link</MenuItem>
        <MenuSubmenu label="More">
          <MenuItem onclick={run("print")}>Print</MenuItem>
        </MenuSubmenu>
      </MenuSubmenu>
      <MenuSubmenu label="Import" disabled>
        <MenuItem>Never shown</MenuItem>
      </MenuSubmenu>
      <MenuItem onclick={run("close")}>Close</MenuItem>
    {/if}
  </Menu>
  <button type="button" data-test="after">After</button>
  <output data-test="state">{open} {checked} {value}</output>
</div>
