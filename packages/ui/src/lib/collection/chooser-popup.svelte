<!-- Internal. The popup of a chooser: the search field, the list, and a footer. Beside the box
     it is the raised popup; on a compact viewport it is a sheet, with the sheet's handle,
     heading and close button around the same content. One element for both, and the content
     always in the same boxes, so that what is kept mounted keeps its state when the next
     opening is the other one. -->
<script lang="ts" generics="V extends OptionValue, O extends OptionItem<OptionValue>">
  import type { Attachment } from "svelte/attachments";
  import { getUiConfig } from "../config/context.svelte.js";
  import { swipeToDismiss } from "../gestures/swipe.js";
  import ModalHeader from "../layers/modal-header.svelte";
  import { anchorTo, lengthAt } from "../positioning/anchor-to.js";
  import { useRecipe } from "../recipes/use-recipe.js";
  import { scrollEdges } from "../scroll-area/edges.js";
  import SheetHandle from "../sheet/sheet-handle.svelte";
  import { backdropRecipe, popupRecipe, sheetRecipe } from "../theme/recipes.js";
  import ChooserSearch from "./chooser-search.svelte";
  import type { ChooserPopupProps } from "./listbox.js";
  import OptionList from "./option-list.svelte";
  import type { OptionItem, OptionValue } from "./types.js";

  const {
    chooser,
    name,
    title,
    labelledBy,
    label,
    recipe,
    classes,
    size,
    multiple = false,
    selected,
    query,
    narrowedBy,
    quiet,
    searchLabelledBy,
    searchClear,
    loading,
    labels,
    option,
    empty,
    action,
    footer,
    placement = "bottom-start",
    offset,
    flip,
    shift,
    viewportPadding,
    matchAnchorWidth = true,
  }: ChooserPopupProps<V, O> = $props();

  const config = getUiConfig();
  const popup = useRecipe(popupRecipe);
  const sheetStyle = useRecipe(sheetRecipe);
  const veil = useRecipe(backdropRecipe);

  const { overlay, list } = $derived(chooser);
  const id = $derived(chooser.popupId);
  const sheet = $derived(chooser.sheet);
  const searchable = $derived(chooser.searchable);
  // With a search field the keyboard is inside it, so it is a dialog. A sheet always is.
  const dialog = $derived(sheet || searchable);
  const titled = $derived(sheet && title !== undefined);

  // The box the trigger stands in: the list opens under all of it, and is as wide.
  const box = $derived(
    overlay.trigger?.closest<HTMLElement>("[data-ui$='.control']") ?? overlay.trigger,
  );
  const place: Attachment<HTMLElement> = (node) =>
    sheet
      ? swipeToDismiss({
          toward: "bottom",
          dismiss: () => overlay.request(false, "swipe"),
          backdrop: () => overlay.backdrop,
        })(node)
      : anchorTo(box, {
          placement,
          // Asked once it is shown: a token measures as zero in a popover that is closed.
          offset: offset ?? (() => lengthAt(node, "var(--ui-popup-offset, 0px)")),
          flip,
          shift,
          viewportPadding,
          matchAnchorWidth,
        })(node);

  // A press in the list never takes focus from where the keyboard is: the trigger beside the
  // list, or the field at its top. What is pressed in a footer, and a field, still gets it.
  function keepFocus(event: MouseEvent): void {
    const pressed = event.target instanceof Element ? event.target : null;
    const takes = pressed?.closest("input, textarea, button, a[href], [tabindex]");
    if (takes && takes !== event.currentTarget) return;
    event.preventDefault();
  }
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
  <!-- svelte-ignore a11y_no_static_element_interactions (the press only keeps focus where it
       is; nothing is pressed here that a key does not do) -->
  <div
    data-ui={sheet ? "sheet" : `${name}.popup`}
    {id}
    popover="manual"
    role={dialog ? "dialog" : undefined}
    aria-modal={sheet ? "true" : undefined}
    aria-labelledby={dialog && label === undefined
      ? titled
        ? `${id}-title`
        : labelledBy
      : undefined}
    aria-label={dialog ? label : undefined}
    tabindex="-1"
    data-state={overlay.presence.state}
    data-presentation={sheet ? "sheet" : "popover"}
    inert={!overlay.open}
    class={sheet ? sheetStyle.root() : popup.root(undefined, recipe.part("popup", classes?.popup))}
    onmousedown={keepFocus}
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
        part={(part) => sheetStyle.part(part)}
      />
    {/if}
    {#if searchable}
      <div
        class={sheet ? "flex-none px-ui-modal pb-(--ui-modal-gap,0.5rem)" : "flex-none p-1 pb-0"}
      >
        <ChooserSearch
          {name}
          {list}
          {recipe}
          {classes}
          {size}
          value={query}
          label={labels.search}
          labelledBy={searchLabelledBy}
          clear={searchClear}
          onquery={chooser.setQuery}
          onkeydown={chooser.searchKey}
          bind:ref={chooser.search}
        />
      </div>
    {/if}
    <!-- In a sheet the body scrolls, and the popup's own surface is a plain container in it. -->
    <div
      data-ui={sheet ? "sheet.body" : undefined}
      data-shadows={sheet ? "" : undefined}
      class={sheet ? sheetStyle.part("body", searchable ? "pt-0" : undefined) : "contents"}
      {@attach sheet && scrollEdges()}
    >
      <div data-ui={sheet ? `${name}.popup` : undefined} class="contents">
        <OptionList
          {name}
          {list}
          sections={chooser.shown.sections}
          {recipe}
          {classes}
          {size}
          {sheet}
          {multiple}
          {selected}
          query={narrowedBy ?? query}
          {option}
          {empty}
          emptyText={(narrowedBy ?? query).trim() === "" ? labels.empty : labels.noMatches}
          {quiet}
          {loading}
          loadingText={labels.loading}
          {labelledBy}
          {label}
          focusable={sheet && !searchable}
          onchoose={chooser.choose}
          onkeydown={chooser.listKey}
        />
      </div>
    </div>
    {#if footer || (sheet && action)}
      <div
        data-ui={sheet ? "sheet.footer" : `${name}.footer`}
        class={sheet ? sheetStyle.part("footer") : recipe.part("footer", classes?.footer)}
      >
        {#if sheet && action}{@render action()}{/if}
        {#if footer}{@render footer()}{/if}
      </div>
    {/if}
  </div>
{/if}
