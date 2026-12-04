<script lang="ts">
  import type { Attachment } from "svelte/attachments";
  import { on } from "svelte/events";
  import { anchorTo, lengthAt } from "../positioning/anchor-to.js";
  import { useRecipe } from "../recipes/use-recipe.js";
  import { menuRecipe, popupRecipe } from "../theme/recipes.js";
  import MenuList from "./menu-list.svelte";
  import MenuRow from "./menu-row.svelte";
  import { useLevel } from "./menu-root.svelte.js";
  import { SubmenuState } from "./submenu-state.svelte.js";
  import type { MenuSubmenuProps } from "./types.js";

  let {
    label,
    disabled = false,
    open: openProp = $bindable(),
    children,
    onopenchange,
    classes,
    ref = $bindable(),
    id: idProp,
    ...rest
  }: MenuSubmenuProps = $props();
  const open = $derived(openProp ?? false);

  const uid = $props.id();
  const parent = useLevel("MenuSubmenu");
  const recipe = useRecipe(popupRecipe, menuRecipe);
  const id = $derived(idProp ?? uid);

  const submenu = parent
    ? new SubmenuState({
        parent,
        id: () => id,
        open: () => open,
        write: (next) => {
          openProp = next;
        },
        onopenchange: () => onopenchange,
        disabled: () => disabled,
        label: () => label,
        children: () => children,
      })
    : undefined;

  // Beside its row, on the side the text runs to. In a sheet it has no surface: the menu
  // shows its items in the place of the level it was opened from.
  const place: Attachment<HTMLElement> = (node) => {
    const row = submenu?.row ?? null;
    const rtl = row !== null && getComputedStyle(row).direction === "rtl";
    const placed = anchorTo(row, {
      placement: rtl ? "left-start" : "right-start",
      // Its border on the border of the menu it opens from: past that menu's padding.
      offset: () => lengthAt(node, "var(--ui-menu-padding, 0.25rem)"),
    })(node);
    // The pointer has arrived: the menu it came from stops waiting for it to settle.
    const arrived = on(node, "pointerenter", () => {
      parent?.keep();
    });
    return () => {
      arrived();
      placed?.();
    };
  };
</script>

{#if parent && submenu}
  <MenuRow
    {...rest}
    bind:ref
    {id}
    level={parent}
    role="menuitem"
    {label}
    labelId={submenu.labelId}
    {disabled}
    {classes}
    chevron
    aria-haspopup="menu"
    aria-expanded={open}
    aria-controls={open ? submenu.level.id : undefined}
    onactivate={(event) => {
      // A click that a key made says so: it has no count of presses.
      submenu.request(true, "trigger", event.detail === 0);
    }}
    {@attach submenu.overlay.holdTrigger}
  />
  {#if !parent.root.sheet && submenu.overlay.mounted}
    <div
      data-ui="menu"
      popover="manual"
      data-state={submenu.overlay.presence.state}
      data-presentation="popover"
      inert={!open}
      class={recipe.root({ presentation: "popover" }, classes?.menu)}
      {@attach submenu.overlay.hold}
      {@attach place}
    >
      <MenuList level={submenu.level} labelledBy={submenu.labelId}>
        {@render children()}
      </MenuList>
    </div>
  {/if}
{/if}
