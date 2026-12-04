<!-- Internal. The segments of one value: a group of spinbuttons that are typed into, drawn
     from a `SegmentedEntry`. -->
<script lang="ts">
  import { onMount } from "svelte";
  import type { Attachment } from "svelte/attachments";
  import type { ClassValue } from "svelte/elements";
  import type { FieldState } from "../field/field-state.svelte.js";
  import type { SegmentedEntry } from "./segmented-entry.svelte.js";
  import { segmentName } from "./typing.js";

  interface Props {
    entry: SegmentedEntry;
    /** The `data-ui` name of the control: `date-input`. */
    name: string;
    field: FieldState;
    /** The consumer's attributes, for a group that is the field's target. */
    rest?: Record<string, unknown>;
    /** For one of two groups in a box: its part, its id, and what it is called beside the other. */
    own?: { part: "start" | "end"; id: string; label: string };
    /** Says the keys that clear, where a button does it for a pointer. */
    clearable?: boolean;
    /** Says the key that opens the control's popup. */
    opens?: boolean;
    classes: Record<"input" | "segment" | "literal", ClassValue>;
    ref?: HTMLDivElement | null;
  }

  let {
    entry,
    name,
    field,
    rest,
    own,
    clearable = false,
    opens = false,
    classes,
    ref = $bindable(),
  }: Props = $props();

  // A segment is editable once the page can take what is typed: before that the browser would
  // write the text into it itself.
  let mounted = $state(false);
  onMount(() => {
    mounted = true;
  });

  const named = $derived(field.groupProps);
  const id = $derived(own?.id ?? named.id);
  // A name ends with the field's: its label by id, or the text it was given.
  const by = $derived(named["aria-labelledby"]);
  const calls = (first?: string): string =>
    [first, own?.label, named["aria-label"]].filter((text) => text !== undefined).join(", ");
  const attributes = $derived(
    own
      ? { id, "aria-label": calls(), "aria-labelledby": by && `${id} ${by}` }
      : { ...rest, ...named },
  );
  // The first segment of the control says the error: of two groups, the start's.
  const errorId = $derived(
    field.errors.length > 0 && own?.part !== "end" ? field.errorId : undefined,
  );
  const first = $derived(entry.kinds.at(0));
  const shortcuts = $derived(
    [clearable ? "Backspace Delete" : "", opens ? "Alt+ArrowDown" : ""].join(" ").trim() ||
      undefined,
  );

  // The text is the entry's. What an input method left in a segment is written over.
  const shows =
    (text: string): Attachment<HTMLElement> =>
    (node) => {
      if (node.textContent !== text) node.textContent = text;
    };
</script>

<!-- svelte-ignore a11y_no_noninteractive_tabindex (no tab stop: a press beside the segments
     lands here, and is passed on to one of them) -->
<div
  data-ui="{name}.{own?.part ?? 'input'}"
  {...attributes}
  bind:this={ref}
  role="group"
  tabindex={entry.disabled ? undefined : -1}
  aria-disabled={entry.disabled ? true : undefined}
  class={classes.input}
  {@attach entry.attach}
>
  {#each entry.items as item, index (index)}
    {#if item.kind === "literal"}
      <span data-ui="{name}.literal" aria-hidden="true" class={classes.literal}>{item.text}</span>
    {:else}
      {@const segment = `${id}-${segmentName(item.kind)}`}
      <span
        id={segment}
        data-ui="{name}.segment"
        data-segment={segmentName(item.kind)}
        data-placeholder={item.empty ? "" : undefined}
        role="spinbutton"
        tabindex={item.tabindex}
        contenteditable={mounted && !entry.disabled ? "true" : undefined}
        inputmode={item.numeric && !entry.readonly ? "numeric" : "none"}
        spellcheck="false"
        autocorrect="off"
        autocapitalize="off"
        aria-label={calls(item.label)}
        aria-labelledby={by && `${segment} ${by}`}
        aria-describedby={item.kind === first ? errorId : undefined}
        aria-valuemin={item.min}
        aria-valuemax={item.max}
        aria-valuenow={item.now}
        aria-valuetext={item.spoken}
        aria-required={field.required ? true : undefined}
        aria-invalid={field.invalid ? true : undefined}
        aria-readonly={entry.readonly ? true : undefined}
        aria-disabled={entry.disabled ? true : undefined}
        aria-keyshortcuts={shortcuts}
        class={classes.segment}
        {@attach shows(item.text)}>{item.text}</span
      >
    {/if}
  {/each}
</div>
