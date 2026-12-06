<script lang="ts">
  import { DEV } from "esm-env";
  import type { Attachment } from "svelte/attachments";
  import { getUiConfig } from "../config/context.svelte.js";
  import { useDefaults } from "../config/use-defaults.js";
  import { swipeToDismiss } from "../gestures/swipe.js";
  import Content from "../internal/content.svelte";
  import ModalHeader from "../layers/modal-header.svelte";
  import { Overlay } from "../layers/overlay.svelte.js";
  import { anchorTo, lengthAt } from "../positioning/anchor-to.js";
  import { presentationFor } from "../presentation/viewport.svelte.js";
  import { useRecipe } from "../recipes/use-recipe.js";
  import { scrollEdges } from "../scroll-area/edges.js";
  import SheetHandle from "../sheet/sheet-handle.svelte";
  import { backdropRecipe, popoverRecipe, popupRecipe, sheetRecipe } from "../theme/recipes.js";
  import type { PopoverProps } from "./types.js";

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
    closeOnEscape: closeOnEscapeProp,
    closeOnOutsidePress: closeOnOutsidePressProp,
    closeOnFocusOut: closeOnFocusOutProp,
    initialFocus,
    returnFocus,
    keepMounted: keepMountedProp,
    trigger,
    children,
    onopenchange,
    class: className,
    classes,
    ref = $bindable(),
    id: idProp,
    ...rest
  }: PopoverProps = $props();
  const open = $derived(openProp ?? false);

  const uid = $props.id();
  const defaults = useDefaults("Popover", [
    "placement",
    "offset",
    "closeOnEscape",
    "closeOnOutsidePress",
    "closeOnFocusOut",
    "keepMounted",
  ]);
  const config = getUiConfig();
  // Beside its anchor it is the raised popup. As a sheet it is a plain container in the
  // sheet's body, and the chrome around it is the sheet's.
  const recipe = useRecipe(popupRecipe, popoverRecipe);
  const plain = useRecipe(popoverRecipe);
  const sheetStyle = useRecipe(sheetRecipe);
  const veil = useRecipe(backdropRecipe);

  const id = $derived(idProp ?? uid);
  const titleId = $derived(`${id}-title`);
  const placement = $derived(placementProp ?? defaults()?.placement ?? "bottom");
  const offset = $derived(offsetProp ?? defaults()?.offset);

  const overlay: Overlay = new Overlay({
    kind: () => (presentationFor(presentation) === "sheet" ? "modal" : "popup"),
    id: () => id,
    popup: "dialog",
    open: () => open,
    write: (next) => {
      openProp = next;
    },
    onopenchange: () => onopenchange,
    anchor: () => (anchor instanceof HTMLElement ? anchor : null),
    closeOnEscape: () => closeOnEscapeProp ?? defaults()?.closeOnEscape ?? true,
    closeOnOutsidePress: () => closeOnOutsidePressProp ?? defaults()?.closeOnOutsidePress ?? true,
    closeOnFocusOut: () => closeOnFocusOutProp ?? defaults()?.closeOnFocusOut ?? true,
    initialFocus: () => initialFocus,
    focusText: () => !overlay.modal,
    returnFocus: () => returnFocus ?? true,
    keepMounted: () => keepMountedProp ?? defaults()?.keepMounted ?? false,
  });

  const sheet = $derived(overlay.modal);
  // The trigger is the anchor where there is one.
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
            offset ??
            (() => lengthAt(node, "var(--ui-popover-offset, var(--ui-popup-offset, 0px))")),
          flip,
          shift,
          viewportPadding,
          matchAnchorWidth,
        })(node);

  if (DEV) {
    $effect(() => {
      const named = title !== undefined || rest["aria-label"] || rest["aria-labelledby"];
      if (!named) {
        console.warn(
          "[@privaty/ui] Popover: no name. Give it a title, or an aria-label or aria-labelledby.",
        );
      }
    });
  }
</script>

{#if trigger}{@render trigger({ props: overlay.triggerProps, open })}{/if}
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
  <!-- One surface for both presentations, and the content always in the same two boxes, so
       that what is kept mounted keeps its state when the next opening is the other one. -->
  <div
    data-ui={sheet ? "sheet" : "popover"}
    aria-labelledby={title === undefined ? undefined : titleId}
    {...rest}
    {id}
    popover="manual"
    role="dialog"
    aria-modal={sheet ? "true" : undefined}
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
        {title}
        closeLabel={config.labels.sheet.close}
        grip
        part={(name) => sheetStyle.part(name)}
      />
    {:else if title !== undefined}
      <h2 id={titleId} data-ui="popover.title" class={recipe.part("title", classes?.title)}>
        <Content value={title} />
      </h2>
    {/if}
    <div
      data-ui={sheet ? "sheet.body" : "popover.body"}
      data-shadows={sheet ? "" : undefined}
      class={sheet ? sheetStyle.part("body") : recipe.part("body", classes?.body)}
      {@attach sheet &&
        scrollEdges("vertical", { labelledBy: title === undefined ? undefined : titleId })}
    >
      <div
        data-ui={sheet ? "popover" : undefined}
        class={sheet ? plain.root({ presentation: "sheet" }, className) : "contents"}
      >
        {@render children({ close: overlay.close })}
      </div>
    </div>
  </div>
{/if}
