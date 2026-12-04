<script lang="ts">
  import {
    Badge,
    Button,
    Dialog,
    IconButton,
    Menu,
    MenuCheckboxItem,
    type MenuCloseReason,
    MenuGroup,
    MenuItem,
    MenuRadioGroup,
    MenuRadioItem,
    MenuSeparator,
    MenuSubmenu,
    Popover,
    Tile,
  } from "@privaty/ui";
  import Copy from "@lucide/svelte/icons/copy";
  import Ellipsis from "@lucide/svelte/icons/ellipsis";
  import ExternalLink from "@lucide/svelte/icons/external-link";
  import Pencil from "@lucide/svelte/icons/pencil";
  import Share from "@lucide/svelte/icons/share-2";
  import Trash from "@lucide/svelte/icons/trash-2";

  type Density = "compact" | "comfortable" | "spacious";
  type Sort = "name" | "date" | "size";

  let log = $state("Nothing yet");
  let wrap = $state(true);
  let numbers = $state(false);
  let minimap = $state(true);
  let density = $state<Density>("comfortable");
  let sort = $state<Sort>("name");
  let extra = $state(false);
  let point = $state<{ x: number; y: number } | null>(null);
  let atPoint = $state(false);

  const rows = Array.from({ length: 40 }, (_, index) => `Row ${String(index + 1)}`);

  function did(what: string): () => void {
    return () => {
      log = what;
    };
  }

  function report(open: boolean, detail: { reason: MenuCloseReason }): void {
    log = `${open ? "opened" : "closed"}: ${detail.reason}`;
  }

  function context(event: MouseEvent): void {
    event.preventDefault();
    point = { x: event.clientX, y: event.clientY };
    atPoint = true;
  }
</script>

<h1 class="sr-only">Menu</h1>

<Tile
  title="Actions from a button"
  description="Arrow keys move and wrap, typing jumps to an item, Enter or Space runs it, Escape closes, Tab closes and moves on. The line beside the buttons says what happened."
>
  <div class="flex flex-wrap items-center gap-3">
    <Menu onopenchange={report}>
      {#snippet trigger({ props })}
        <Button {...props}>Actions</Button>
      {/snippet}
      <MenuItem icon={Pencil} shortcut="F2" onclick={did("Rename")}>Rename</MenuItem>
      <MenuItem icon={Copy} shortcut="Ctrl D" onclick={did("Duplicate")}>Duplicate</MenuItem>
      <MenuItem icon={Share} disabled onclick={did("Share")}>Share</MenuItem>
      <MenuSeparator />
      <MenuItem icon={Trash} tone="critical" onclick={did("Delete")}>Delete</MenuItem>
    </Menu>
    <Menu placement="bottom-end">
      {#snippet trigger({ props })}
        <IconButton {...props} icon={Ellipsis} label="More" />
      {/snippet}
      <MenuItem onclick={did("Open")}>Open</MenuItem>
      <MenuItem onclick={did("Open in a new window")}>Open in a new window</MenuItem>
      <MenuItem onclick={did("Properties")}>Properties</MenuItem>
    </Menu>
    <Button>A button beside them</Button>
    <p data-test="log" class="text-ui-sm text-ui-muted">{log}</p>
  </div>
</Tile>

<Tile
  title="Items that are switched and chosen"
  description="Checkbox and radio items hold a state. The first menu closes on a choice, as every menu does. The second stays open: closeOnSelect is off on the menu."
>
  <div class="flex flex-wrap items-center gap-3">
    <Menu>
      {#snippet trigger({ props })}
        <Button {...props}>View</Button>
      {/snippet}
      <MenuCheckboxItem bind:checked={wrap}>Wrap lines</MenuCheckboxItem>
      <MenuCheckboxItem bind:checked={numbers}>Line numbers</MenuCheckboxItem>
      <MenuCheckboxItem bind:checked={minimap} disabled>Minimap</MenuCheckboxItem>
    </Menu>
    <Menu closeOnSelect={false}>
      {#snippet trigger({ props })}
        <Button {...props}>Display</Button>
      {/snippet}
      <MenuRadioGroup label="Density" bind:value={density}>
        <MenuRadioItem value="compact">Compact</MenuRadioItem>
        <MenuRadioItem value="comfortable">Comfortable</MenuRadioItem>
        <MenuRadioItem value="spacious">Spacious</MenuRadioItem>
      </MenuRadioGroup>
      <MenuSeparator />
      <MenuRadioGroup label="Sort by" bind:value={sort}>
        <MenuRadioItem value="name">Name</MenuRadioItem>
        <MenuRadioItem value="date">Date</MenuRadioItem>
        <MenuRadioItem value="size">Size</MenuRadioItem>
      </MenuRadioGroup>
      <MenuSeparator />
      <MenuItem closeOnSelect>Done</MenuItem>
    </Menu>
    <p class="text-ui-sm text-ui-muted">
      wrap {wrap}, numbers {numbers}, density {density}, sort {sort}
    </p>
  </div>
</Tile>

<Tile
  title="Submenus"
  description="A row with a chevron opens a menu beside it: on a press, on ArrowRight, and when the pointer rests on it. ArrowLeft or Escape closes one level. Moving the pointer straight toward the submenu keeps it open across the rows on the way."
>
  <div class="flex flex-wrap items-center gap-3">
    <Menu>
      {#snippet trigger({ props })}
        <Button {...props}>File</Button>
      {/snippet}
      <MenuItem onclick={did("New")}>New</MenuItem>
      <MenuSubmenu label="Share" icon={Share}>
        <MenuItem onclick={did("Copy link")}>Copy link</MenuItem>
        <MenuItem onclick={did("Email")}>Email</MenuItem>
        <MenuSubmenu label="More">
          <MenuItem onclick={did("Print")}>Print</MenuItem>
          <MenuItem onclick={did("Export as PDF")}>Export as PDF</MenuItem>
        </MenuSubmenu>
      </MenuSubmenu>
      <MenuSubmenu label="Open recent">
        <MenuItem onclick={did("report.md")}>report.md</MenuItem>
        <MenuItem onclick={did("notes.md")}>notes.md</MenuItem>
        <MenuItem onclick={did("budget.csv")}>budget.csv</MenuItem>
      </MenuSubmenu>
      <MenuSubmenu label="Import" disabled>
        <MenuItem>Never shown</MenuItem>
      </MenuSubmenu>
      <MenuSeparator />
      <MenuItem onclick={did("Close")}>Close</MenuItem>
    </Menu>
    <div dir="rtl">
      <Menu>
        {#snippet trigger({ props })}
          <Button {...props}>Right to left</Button>
        {/snippet}
        <MenuItem>First</MenuItem>
        <MenuSubmenu label="Opens to the left">
          <MenuItem>One</MenuItem>
          <MenuItem>Two</MenuItem>
        </MenuSubmenu>
      </Menu>
    </div>
  </div>
</Tile>

<Tile
  title="Links, descriptions and what stands at the end"
  description="An item with href is a real link: a modifier or the middle button opens it in a new tab. A description is a second line, read after the label. Free content goes at the end of a row."
>
  <div class="flex flex-wrap items-center gap-3">
    <Menu>
      {#snippet trigger({ props })}
        <Button {...props}>Go to</Button>
      {/snippet}
      <MenuItem href="/popover">Popover</MenuItem>
      <MenuItem href="/select">Select</MenuItem>
      <MenuItem href="/dialog" disabled>Dialog, disabled</MenuItem>
      <MenuItem href="https://svelte.dev" target="_blank" rel="noreferrer" icon={ExternalLink}>
        Svelte, in a new tab
      </MenuItem>
    </Menu>
    <Menu>
      {#snippet trigger({ props })}
        <Button {...props}>Account</Button>
      {/snippet}
      <MenuItem description="Name, picture and language">Profile</MenuItem>
      <MenuItem description="Two unread">
        Notifications
        {#snippet trailing()}<Badge tone="accent">2</Badge>{/snippet}
      </MenuItem>
      <MenuItem
        description="A label that is far too long to fit the widest a menu will ever be is cut off"
      >
        A label that is far too long to fit the widest a menu will ever be is cut off
      </MenuItem>
      <MenuSeparator />
      <MenuItem tone="critical">Sign out</MenuItem>
    </Menu>
  </div>
</Tile>

<Tile
  title="A long menu, and one that changes"
  description="The first scrolls, and keeps the focused item in view. The second gains and loses an item while it is open; the arrow keys go through whatever is there, in order."
>
  <div class="flex flex-wrap items-center gap-3">
    <Menu>
      {#snippet trigger({ props })}
        <Button {...props}>Forty rows</Button>
      {/snippet}
      {#each rows as row (row)}
        <MenuItem>{row}</MenuItem>
      {/each}
    </Menu>
    <Menu closeOnSelect={false}>
      {#snippet trigger({ props })}
        <Button {...props}>Changing</Button>
      {/snippet}
      <MenuItem>First</MenuItem>
      {#if extra}<MenuItem>Added in between</MenuItem>{/if}
      <MenuItem
        onclick={() => {
          extra = !extra;
        }}
      >
        {extra ? "Remove the item above" : "Add an item above"}
      </MenuItem>
      <MenuItem>Last</MenuItem>
    </Menu>
  </div>
</Tile>

<Tile
  title="As a sheet"
  description="What a menu is on a compact viewport, forced here. Rows are taller, shortcuts are hidden, and a submenu takes the place of the list, with a way back."
>
  <div class="flex flex-wrap items-center gap-3">
    <Menu title="Document" presentation="sheet" onopenchange={report}>
      {#snippet trigger({ props })}
        <Button {...props}>Open as a sheet</Button>
      {/snippet}
      <MenuItem icon={Pencil} shortcut="F2" onclick={did("Rename")}>Rename</MenuItem>
      <MenuSubmenu label="Share" icon={Share}>
        <MenuItem onclick={did("Copy link")}>Copy link</MenuItem>
        <MenuSubmenu label="More">
          <MenuItem onclick={did("Print")}>Print</MenuItem>
        </MenuSubmenu>
      </MenuSubmenu>
      <MenuCheckboxItem bind:checked={wrap} closeOnSelect={false}>Wrap lines</MenuCheckboxItem>
      <MenuSeparator />
      <MenuItem icon={Trash} tone="critical" onclick={did("Delete")}>Delete</MenuItem>
    </Menu>
    <Menu presentation="sheet">
      {#snippet trigger({ props })}
        <Button {...props}>Without a title</Button>
      {/snippet}
      <MenuItem>One</MenuItem>
      <MenuItem>Two</MenuItem>
    </Menu>
  </div>
</Tile>

<Tile
  title="Inside other layers, and at a point"
  description="In a dialog and in a popover, Escape closes the menu only. The box opens a menu where it is pressed with the right button."
>
  <div class="flex flex-wrap items-start gap-3">
    <Dialog title="A dialog">
      {#snippet trigger({ props })}
        <Button {...props}>Dialog</Button>
      {/snippet}
      <Menu>
        {#snippet trigger({ props })}
          <Button {...props}>Menu in a dialog</Button>
        {/snippet}
        <MenuItem>One</MenuItem>
        <MenuSubmenu label="More">
          <MenuItem>Two</MenuItem>
        </MenuSubmenu>
      </Menu>
    </Dialog>
    <Popover title="A popover">
      {#snippet trigger({ props })}
        <Button {...props}>Popover</Button>
      {/snippet}
      <Menu>
        {#snippet trigger({ props })}
          <Button {...props}>Menu in a popover</Button>
        {/snippet}
        <MenuItem>One</MenuItem>
        <MenuItem>Two</MenuItem>
      </Menu>
    </Popover>
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <div
      data-test="area"
      class="grid h-24 w-64 place-items-center rounded-ui-control border-ui border-dashed border-ui-line text-ui-sm text-ui-muted"
      oncontextmenu={context}
    >
      Press here with the right button
    </div>
    <Menu bind:open={atPoint} anchor={point} aria-label="Area" placement="bottom-start" offset={0}>
      <MenuItem onclick={did("Paste")}>Paste</MenuItem>
      <MenuItem onclick={did("Select all")}>Select all</MenuItem>
    </Menu>
  </div>
</Tile>

<Tile
  title="Grouped"
  description="Groups have a label that names them. A separator is a line from edge to edge."
>
  <div class="flex flex-wrap items-center gap-3">
    <Menu>
      {#snippet trigger({ props })}
        <Button {...props}>Insert</Button>
      {/snippet}
      <MenuGroup label="Text">
        <MenuItem>Heading</MenuItem>
        <MenuItem>Paragraph</MenuItem>
      </MenuGroup>
      <MenuSeparator />
      <MenuGroup label="Media">
        <MenuItem>Image</MenuItem>
        <MenuItem>Video</MenuItem>
      </MenuGroup>
    </Menu>
  </div>
</Tile>
