<!-- Internal. What every modal surface is made of: a backdrop, and a surface in the top layer
     with a header, a body that scrolls and a footer. `Dialog`, `ConfirmDialog`, `Drawer` and
     `Sheet` are each an `Overlay`, a recipe and this.

     A sheet and a drawer are a popover of their own beside the backdrop. A dialog is written
     inside its backdrop (`scrollsWhole`), which is then the one popover and what scrolls the
     dialog when it is taller than the room.

     The surface is a `<div>` with the dialog role, not a `<dialog>`: a browser moves focus
     into a `<dialog>` that is shown as a popover by rules of its own, to the close button here,
     and WebKit does so after the overlay has put focus where it belongs. -->
<script lang="ts">
  import { DEV } from "esm-env";
  import type { Attachment } from "svelte/attachments";
  import { swipeToDismiss } from "../gestures/swipe.js";
  import { tabStopsIn } from "../internal/focusable.js";
  import { scrollEdges } from "../scroll-area/edges.js";
  import ModalHeader from "./modal-header.svelte";
  import type { ModalFrameProps } from "./types.js";

  let {
    overlay,
    component,
    name,
    partsName = name,
    id,
    title,
    description,
    closeLabel,
    trapped = false,
    scrollsWhole = false,
    attributes,
    marks,
    class: className,
    backdropClass,
    part,
    lead,
    grip,
    swipe,
    body,
    footer,
    ref = $bindable(),
  }: ModalFrameProps = $props();

  const swiping: Attachment<HTMLElement> | undefined = $derived(
    swipe === undefined
      ? undefined
      : swipeToDismiss({
          toward: swipe,
          dismiss: () => overlay.request(false, "swipe"),
          backdrop: () => overlay.backdrop,
        }),
  );

  if (DEV) {
    $effect(() => {
      const named =
        title !== undefined ||
        Boolean(attributes["aria-label"]) ||
        Boolean(attributes["aria-labelledby"]);
      if (overlay.open && !named) {
        console.warn(
          `[@privaty/ui] ${component}: no name. Give it a title, or an aria-label or ` +
            "aria-labelledby.",
        );
      }
    });
    $effect(() => {
      const { surface } = overlay;
      if (overlay.open && trapped && surface && tabStopsIn(surface).length === 0) {
        console.warn(
          `[@privaty/ui] ${component}: nothing closes it. With the close button, Escape and ` +
            "the outside press all off, the content has to offer a way out.",
        );
      }
    });
  }
</script>

{#snippet surface()}
  <div
    data-ui={name}
    role="dialog"
    aria-labelledby={title === undefined ? undefined : `${id}-title`}
    aria-describedby={description === undefined ? undefined : `${id}-description`}
    {...attributes}
    {id}
    popover={scrollsWhole ? undefined : "manual"}
    aria-modal="true"
    tabindex="-1"
    data-state={overlay.presence.state}
    {...marks}
    inert={!overlay.open}
    class={className}
    bind:this={ref}
    {@attach overlay.hold}
    {@attach swiping}
  >
    {#if lead}{@render lead()}{/if}
    <ModalHeader {overlay} {partsName} {id} {title} {description} {closeLabel} {grip} {part} />
    {#if body}
      <div
        data-ui="{partsName}.body"
        data-shadows
        class={part("body")}
        {@attach scrollEdges("vertical", {
          labelledBy: title === undefined ? undefined : `${id}-title`,
        })}
      >
        {@render body()}
      </div>
    {/if}
    {#if footer}
      <div data-ui="{partsName}.footer" class={part("footer")}>{@render footer()}</div>
    {/if}
  </div>
{/snippet}

{#if overlay.mounted}
  <div
    data-ui="{partsName}.backdrop"
    popover="manual"
    data-state={overlay.presence.state}
    class={backdropClass}
    {@attach overlay.holdBackdrop}
  >
    {#if scrollsWhole}{@render surface()}{/if}
  </div>
  {#if !scrollsWhole}{@render surface()}{/if}
{/if}
