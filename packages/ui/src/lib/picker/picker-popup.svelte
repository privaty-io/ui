<!-- Internal. The popup of a picker, around what the picker chooses in: beside the box it is
     the raised popup, and on a compact viewport a sheet, with the sheet's handle, heading and
     close button. One element for both, and the content always in the same boxes, so that what
     is kept mounted keeps its state when the next opening is the other one. -->
<script lang="ts">
  import type { Snippet } from "svelte";
  import type { Attachment } from "svelte/attachments";
  import type { ClassValue } from "svelte/elements";
  import Button from "../button/button.svelte";
  import { getUiConfig } from "../config/context.svelte.js";
  import { swipeToDismiss } from "../gestures/swipe.js";
  import ModalHeader from "../layers/modal-header.svelte";
  import { anchorTo, lengthAt } from "../positioning/anchor-to.js";
  import { useRecipe } from "../recipes/use-recipe.js";
  import { scrollEdges } from "../scroll-area/edges.js";
  import SheetHandle from "../sheet/sheet-handle.svelte";
  import { backdropRecipe, popupRecipe, sheetRecipe } from "../theme/recipes.js";
  import type { Placement } from "../types.js";
  import type { Picker } from "./picker.svelte.js";
  import type { PickerAction, PickerFooterArgs } from "./types.js";

  type Part = "popup" | "footer" | "clearAction";

  interface Props {
    picker: Picker;
    /** The `data-ui` name of the control: `date-picker`. */
    name: string;
    /** The heading of the sheet: the field's label. */
    title?: string | Snippet;
    labelledBy?: string;
    label?: string;
    /** Beside the box it is no dialog: what it holds says what it is, as a listbox does. */
    plain?: boolean;
    part: (part: Part, instance?: ClassValue | null) => string;
    classes?: Partial<Record<Part, ClassValue | null>>;
    children: Snippet;
    /** The action that chooses today, this week or this month. */
    today?: PickerAction;
    /** The action that empties the field. It is offered in a sheet only. */
    clear?: PickerAction;
    footer?: Snippet<[PickerFooterArgs]>;
    placement?: Placement;
    offset?: number;
    flip?: boolean;
    shift?: boolean;
    viewportPadding?: number;
    matchAnchorWidth?: boolean;
  }

  const {
    picker,
    name,
    title,
    labelledBy,
    label,
    plain = false,
    part,
    classes,
    children,
    today,
    clear,
    footer,
    placement = "bottom-start",
    offset,
    flip,
    shift,
    viewportPadding,
    matchAnchorWidth = false,
  }: Props = $props();

  const config = getUiConfig();
  const popup = useRecipe(popupRecipe);
  const sheetStyle = useRecipe(sheetRecipe);
  const veil = useRecipe(backdropRecipe);

  const { overlay } = $derived(picker);
  const id = $derived(picker.popupId);
  const sheet = $derived(picker.sheet);
  const titled = $derived(sheet && title !== undefined);
  const erase = $derived(sheet ? clear : undefined);
  const bare = $derived(plain && !sheet);

  const place: Attachment<HTMLElement> = (node) =>
    sheet
      ? swipeToDismiss({
          toward: "bottom",
          dismiss: () => overlay.request(false, "swipe"),
          backdrop: () => overlay.backdrop,
        })(node)
      : anchorTo(picker.box, {
          placement,
          // Asked once it is shown: a token measures as zero in a popover that is closed.
          offset: offset ?? (() => lengthAt(node, "var(--ui-popup-offset, 0px)")),
          flip,
          shift,
          viewportPadding,
          matchAnchorWidth,
        })(node);
</script>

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
  <div
    data-ui={sheet ? "sheet" : `${name}.popup`}
    {id}
    popover="manual"
    role={bare ? undefined : "dialog"}
    aria-modal={sheet ? "true" : undefined}
    aria-labelledby={bare || label !== undefined ? undefined : titled ? `${id}-title` : labelledBy}
    aria-label={bare ? undefined : label}
    tabindex="-1"
    data-state={overlay.presence.state}
    data-presentation={sheet ? "sheet" : "popover"}
    inert={!overlay.open}
    class={sheet ? sheetStyle.root() : popup.root(undefined, part("popup", classes?.popup))}
    onkeydown={picker.key}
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
        part={(piece) => sheetStyle.part(piece)}
      />
    {/if}
    <!-- In a sheet the body scrolls, and the popup's own surface is a plain container in it. -->
    <div
      data-ui={sheet ? "sheet.body" : undefined}
      data-shadows={sheet ? "" : undefined}
      class={sheet ? sheetStyle.part("body") : "contents"}
      {@attach sheet && scrollEdges()}
    >
      <div
        data-ui={sheet ? `${name}.popup` : undefined}
        class={sheet ? "flex flex-col" : "contents"}
      >
        {@render children()}
      </div>
    </div>
    {#if today || erase || footer}
      <div
        data-ui={sheet ? "sheet.footer" : `${name}.footer`}
        class={sheet ? sheetStyle.part("footer") : part("footer", classes?.footer)}
      >
        {#if erase}
          <Button
            data-ui="{name}.clear-action"
            variant="ghost"
            class={part("clearAction", classes?.clearAction)}
            onclick={erase.run}
          >
            {erase.text}
          </Button>
        {/if}
        {#if today}
          <Button
            data-ui="{name}.today"
            variant="ghost"
            size={sheet ? undefined : "sm"}
            disabled={today.disabled}
            class={today.class}
            onclick={today.run}
          >
            {today.text}
          </Button>
        {/if}
        {#if footer}{@render footer({ close: picker.close })}{/if}
      </div>
    {/if}
  </div>
{/if}
