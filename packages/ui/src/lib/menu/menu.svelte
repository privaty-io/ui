<script lang="ts">
  import { DEV } from "esm-env";
  import { untrack } from "svelte";
  import type { Attachment } from "svelte/attachments";
  import Button from "../button/button.svelte";
  import { getUiConfig } from "../config/context.svelte.js";
  import { useDefaults } from "../config/use-defaults.js";
  import { swipeToDismiss } from "../gestures/swipe.js";
  import Content from "../internal/content.svelte";
  import ModalHeader from "../layers/modal-header.svelte";
  import { Overlay } from "../layers/overlay.svelte.js";
  import type { TriggerProps } from "../layers/types.js";
  import { anchorTo, lengthAt } from "../positioning/anchor-to.js";
  import { presentationFor } from "../presentation/viewport.svelte.js";
  import { useRecipe } from "../recipes/use-recipe.js";
  import { scrollEdges } from "../scroll-area/edges.js";
  import SheetHandle from "../sheet/sheet-handle.svelte";
  import { backdropRecipe, menuRecipe, popupRecipe, sheetRecipe } from "../theme/recipes.js";
  import MenuList from "./menu-list.svelte";
  import { MenuRoot } from "./menu-root.svelte.js";
  import type { MenuProps } from "./types.js";

  let {
    open: openProp = $bindable(),
    anchor,
    title,
    placement: placementProp,
    offset: offsetProp,
    flip,
    shift,
    viewportPadding,
    matchAnchorWidth,
    presentation,
    closeOnEscape,
    closeOnOutsidePress,
    closeOnFocusOut,
    closeOnSelect,
    keepMounted,
    trigger,
    children,
    onopenchange,
    class: className,
    classes,
    ref = $bindable(),
    id: idProp,
    "aria-label": ariaLabelProp,
    "aria-labelledby": ariaLabelledbyProp,
    ...rest
  }: MenuProps = $props();
  const open = $derived(openProp ?? false);

  const uid = $props.id();
  const defaults = useDefaults("Menu", [
    "placement",
    "offset",
    "closeOnEscape",
    "closeOnOutsidePress",
    "closeOnFocusOut",
    "closeOnSelect",
    "keepMounted",
  ]);
  const config = getUiConfig();
  // Beside its trigger it is the raised popup. As a sheet it is a plain container in the
  // sheet's body, and the chrome around it is the sheet's.
  const recipe = useRecipe(popupRecipe, menuRecipe);
  const plain = useRecipe(menuRecipe);
  const sheetStyle = useRecipe(sheetRecipe);
  const veil = useRecipe(backdropRecipe);

  const id = $derived(idProp ?? uid);
  // The name is the list's, and the dialog's where the menu is a sheet. Not the surface's.
  const ariaLabel = $derived(ariaLabelProp ?? undefined);
  const ariaLabelledby = $derived(ariaLabelledbyProp ?? undefined);
  const titleId = $derived(`${id}-title`);
  const placement = $derived(placementProp ?? defaults()?.placement ?? "bottom-start");
  const offset = $derived(offsetProp ?? defaults()?.offset);

  const overlay: Overlay = new Overlay({
    kind: () => (presentationFor(presentation) === "sheet" ? "modal" : "popup"),
    id: () => `${id}-list`,
    popup: "menu",
    open: () => open,
    write: (next) => {
      openProp = next;
    },
    onopenchange: () => onopenchange,
    anchor: () => (anchor instanceof HTMLElement ? anchor : null),
    closeOnEscape: () => closeOnEscape ?? defaults()?.closeOnEscape ?? true,
    closeOnOutsidePress: () => closeOnOutsidePress ?? defaults()?.closeOnOutsidePress ?? true,
    closeOnFocusOut: () => closeOnFocusOut ?? defaults()?.closeOnFocusOut ?? true,
    initialFocus: () => root.start,
    keepMounted: () => keepMounted ?? defaults()?.keepMounted ?? false,
  });
  const root = new MenuRoot(
    overlay,
    () => id,
    () => closeOnSelect ?? defaults()?.closeOnSelect ?? true,
  );

  const sheet = $derived(overlay.modal);
  const triggerProps = $derived<TriggerProps>({
    ...overlay.triggerProps,
    onkeydown: root.triggerKey,
  });
  // The submenu a sheet shows in the menu's place.
  const entered = $derived(sheet ? root.path.at(-1) : undefined);
  const heading = $derived(entered?.label ?? title);

  // A menu without a title is named by its trigger, which needs an id for that.
  let triggerId = $state<string>();
  $effect(() => {
    const button = overlay.trigger;
    if (button && button.id === "") button.id = `${id}-trigger`;
    triggerId = button?.id;
  });
  const namedBy = $derived(ariaLabelledby ?? (title === undefined ? triggerId : titleId));

  const anchored = $derived(overlay.trigger ?? anchor ?? null);
  const place: Attachment<HTMLElement> = (node) =>
    sheet
      ? swipeToDismiss({
          toward: "bottom",
          dismiss: () => overlay.request(false, "swipe"),
          backdrop: () => overlay.backdrop,
        })(node)
      : anchorTo(anchored, {
          placement,
          // Asked once it is shown: a token measures as zero in a popover that is closed.
          offset:
            offset ?? (() => lengthAt(node, "var(--ui-menu-offset, var(--ui-popup-offset, 0px))")),
          flip,
          shift,
          viewportPadding,
          matchAnchorWidth,
        })(node);

  // What it holds is known once it is in the page. With nothing to choose it closes again.
  $effect(() => {
    if (!open || !root.level.list) return;
    untrack(() => {
      if (root.level.rows.length > 0) return;
      if (DEV) console.warn("[@privaty/ui] Menu: it has no items, and does not open.");
      openProp = false;
    });
  });

  if (DEV) {
    $effect(() => {
      if (!open || namedBy !== undefined || ariaLabel !== undefined) return;
      console.warn(
        "[@privaty/ui] Menu: no name. Give it a trigger, a title, or an aria-label or aria-labelledby.",
      );
    });
  }
</script>

{#snippet back()}
  <Button
    data-ui="menu.back"
    variant="ghost"
    size="sm"
    icon={config.icons.chevronLeft}
    class={plain.part("back", classes?.back)}
    onclick={(event) => {
      entered?.leave(event.detail === 0, "close-button");
    }}
  >
    {config.labels.menu.back}
  </Button>
{/snippet}

{#if trigger}{@render trigger({ props: triggerProps, open })}{/if}
{#if overlay.mounted}
  {#if sheet}
    <div
      data-ui="sheet.backdrop"
      popover="manual"
      data-state={overlay.presence.state}
      class={veil.root(undefined, sheetStyle.part("backdrop"))}
      {@attach overlay.holdBackdrop}
    ></div>
  {/if}
  <!-- One surface for both presentations, and the lists always in the same two boxes, so that
       what is kept mounted keeps its state when the next opening is the other one. -->
  <div
    data-ui={sheet ? "sheet" : "menu"}
    {...rest}
    {id}
    popover="manual"
    role={sheet ? "dialog" : undefined}
    aria-modal={sheet ? "true" : undefined}
    aria-labelledby={sheet && ariaLabel === undefined
      ? (ariaLabelledby ?? (heading === undefined ? triggerId : titleId))
      : undefined}
    aria-label={sheet ? ariaLabel : undefined}
    tabindex="-1"
    data-state={overlay.presence.state}
    data-presentation={sheet ? "sheet" : "popover"}
    inert={!open}
    class={sheet ? sheetStyle.root() : recipe.root({ presentation: "popover" }, className)}
    bind:this={ref}
    {@attach overlay.hold}
    {@attach place}
  >
    {#if sheet}
      <SheetHandle class={sheetStyle.part("handle")} onclose={overlay.close} />
      <ModalHeader
        {overlay}
        partsName="sheet"
        {id}
        title={heading}
        closeLabel={config.labels.sheet.close}
        grip
        lead={entered ? back : undefined}
        part={(name) => sheetStyle.part(name)}
      />
    {:else if title !== undefined}
      <!-- A menu beside its button shows no heading, and is named by it all the same. -->
      <div id={titleId} hidden><Content value={title} /></div>
    {/if}
    <div
      data-ui={sheet ? "sheet.body" : undefined}
      data-shadows={sheet ? "" : undefined}
      class={sheet ? sheetStyle.part("body") : "contents"}
      {@attach sheet && scrollEdges()}
    >
      <div
        data-ui={sheet ? "menu" : undefined}
        class={sheet ? plain.root({ presentation: "sheet" }, className) : "contents"}
      >
        <MenuList
          level={root.level}
          hidden={entered !== undefined}
          labelledBy={namedBy}
          label={ariaLabel}
          class={classes?.list}
        >
          {@render children()}
        </MenuList>
        {#if sheet}
          {#each root.path as submenu (submenu)}
            <MenuList
              level={submenu.level}
              hidden={submenu !== entered}
              labelledBy={submenu.labelId}
              class={classes?.list}
            >
              {@render submenu.children()}
            </MenuList>
          {/each}
        {/if}
      </div>
    </div>
  </div>
{/if}
