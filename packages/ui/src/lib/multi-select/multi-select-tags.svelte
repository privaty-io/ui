<!-- Internal. The tags in the box of a MultiSelect, on one line: as many as fit, and then how
     many more there are. A server draws them all and the box clips them; how many fit is known
     once they are measured, and the box has the same size before and after. -->
<script lang="ts" generics="V extends OptionValue, O extends OptionItem<OptionValue>">
  import type { Snippet } from "svelte";
  import type { Attachment } from "svelte/attachments";
  import type { ClassValue } from "svelte/elements";
  import type { CollectionItem } from "../collection/options.js";
  import type { OptionItem, OptionValue } from "../collection/types.js";
  import { tagsInControl } from "../tag/in-control.js";
  import Tag from "../tag/tag.svelte";
  import { watchClipping } from "../truncate/clipping.js";
  import type { Size } from "../types.js";
  import { fitCount } from "./fit.js";
  import type { MultiSelectClasses, MultiSelectTagArgs } from "./types.js";

  interface Props {
    /** The chosen options, in the order they were chosen. */
    items: readonly CollectionItem<V, O>[];
    size: Size | undefined;
    /** Each tag has its button: not while the control is read-only or disabled. */
    removable: boolean;
    /** What names the list of tags: the id of the field's label. */
    labelledBy: string | undefined;
    tag: Snippet<[MultiSelectTagArgs<O>]> | undefined;
    recipe: { part: (part: "tags" | "overflow", instance?: ClassValue | null) => string };
    classes: MultiSelectClasses | undefined;
    onremove: (item: CollectionItem<V, O>) => void;
  }

  const { items, size, removable, labelledBy, tag, recipe, classes, onremove }: Props = $props();

  tagsInControl();

  // More than a box holds. What is chosen beyond them is in the count, and is not drawn.
  const most = 24;
  const drawn = $derived(items.slice(0, most));
  let fit = $state<number | null>(null);
  const shown = $derived(Math.min(fit ?? drawn.length, drawn.length));
  const more = $derived(items.length - shown);

  function measure(row: HTMLElement): void {
    const tags = [...row.querySelectorAll<HTMLElement>(":scope > [data-ui='tag']")];
    const first = tags.at(0);
    const sizer = row.querySelector<HTMLElement>(":scope > [data-sizer]");
    if (!first || !sizer) return;
    // The first may be squeezed as it stands: it is asked for the width it would like.
    first.style.flexShrink = "0";
    const widths = tags.map((node) => node.getBoundingClientRect().width);
    first.style.flexShrink = "";
    // A computed length is in pixels: "4px".
    const gap = Number(getComputedStyle(row).columnGap.slice(0, -2));
    const count = sizer.getBoundingClientRect().width;
    const beyond = Number(row.dataset.beyond);
    fit = fitCount(widths, Number.isNaN(gap) ? 0 : gap, row.clientWidth, count, beyond);
  }

  // Measured when the box changes size, when the tags or their texts change, and when a font
  // arrives, which changes what fits and no box.
  const follow: Attachment<HTMLElement> = (row) =>
    watchClipping(row, () => {
      measure(row);
    });
</script>

<div
  role="list"
  aria-labelledby={labelledBy}
  data-ui="multi-select.tags"
  data-beyond={items.length - drawn.length}
  class={recipe.part("tags", classes?.tags)}
  {@attach follow}
>
  {#each drawn as item, index (item.key)}
    <Tag
      role="listitem"
      {size}
      icon={tag ? undefined : item.option.icon}
      data-hidden={index < shown ? undefined : ""}
      inert={index >= shown}
      onremove={removable
        ? () => {
            onremove(item);
          }
        : undefined}
    >
      {#if tag}{@render tag({ option: item.option })}{:else}{item.text}{/if}
    </Tag>
  {/each}
  {#if more > 0}
    <span
      data-ui="multi-select.overflow"
      aria-hidden="true"
      class={recipe.part("overflow", classes?.overflow)}>+{more}</span
    >
  {/if}
  <!-- As wide as the count can get: the room that is kept for it. -->
  <span data-sizer="" aria-hidden="true" class={recipe.part("overflow", classes?.overflow)}
    >+{items.length}</span
  >
</div>
