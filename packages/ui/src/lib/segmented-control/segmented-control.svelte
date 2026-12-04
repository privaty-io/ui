<script lang="ts" generics="E">
  import { DEV } from "esm-env";
  import { tick, untrack } from "svelte";
  import type { Attachment } from "svelte/attachments";
  import { createAttachmentKey } from "svelte/attachments";
  import { choiceId } from "../collection/choice.js";
  import { firstEnabled } from "../collection/navigation.js";
  import { type CollectionItem, normalizeOptions } from "../collection/options.js";
  import { rovingIndex } from "../collection/roving.js";
  import type { OptionOf, OptionValueOf } from "../collection/types.js";
  import { useDefaults } from "../config/use-defaults.js";
  import FieldFrame from "../field/field-frame.svelte";
  import { FieldState } from "../field/field-state.svelte.js";
  import { handleChoiceReset, owningForm } from "../field/form-reset.svelte.js";
  import Icon from "../icon/icon.svelte";
  import { useRecipe } from "../recipes/use-recipe.js";
  import { edgesOf, watchScrolling, type Edges } from "../scroll-area/edges.js";
  import { fieldRecipe, pressableRecipe, segmentedControlRecipe } from "../theme/recipes.js";
  import { tooltip } from "../tooltip/tooltip.js";
  import { overflowsAlong, placeIndicator, revealAlong } from "../collection/indicator.js";
  import type { SegmentedControlProps } from "./types.js";

  type V = OptionValueOf<E>;
  type O = OptionOf<E>;

  let {
    options,
    value = $bindable(),
    defaultValue,
    iconOnly = false,
    name,
    form,
    option,
    onvaluechange,
    onvaluecommit,
    label,
    labelPlacement,
    description,
    error,
    invalid,
    required,
    disabled,
    readonly,
    size,
    id,
    class: className,
    classes,
    ref = $bindable(),
    onfocus,
    ...rest
  }: SegmentedControlProps<E> = $props();

  const uid = $props.id();
  const defaults = useDefaults("SegmentedControl", ["labelPlacement", "size"]);
  const recipe = useRecipe(fieldRecipe, segmentedControlRecipe);
  const pressable = useRecipe(pressableRecipe);
  let root = $state<HTMLDivElement | null>(null);
  let bar = $state<HTMLElement | null>(null);
  let indicator = $state<HTMLElement | null>(null);

  const collection = $derived(normalizeOptions(options, "SegmentedControl"));
  const items = $derived(collection.items);
  const chosen = $derived(value ?? null);
  const chosenIndex = $derived(items.findIndex((item) => item.key === chosen));
  const mounted = untrack(() => chosen);

  // Where focus is, while it is in the control: the one segment that Tab then stops at.
  let active = $state(-1);
  // Whether the indicator knows where the chosen segment stands. Until it does, on a server
  // and before the page has hydrated, the segment draws its own.
  let placed = $state(false);
  // The segments do not fit: the bar scrolls, and fades at an edge with more beyond it.
  let scrolls = $state(false);
  let edges = $state.raw<Pick<Edges, "left" | "right">>({ left: false, right: false });

  const fieldInput = $derived({
    label,
    labelPlacement,
    description,
    error,
    invalid,
    required,
    disabled,
    readonly,
    size,
    id,
    "aria-label": rest["aria-label"],
    "aria-labelledby": rest["aria-labelledby"],
    "aria-describedby": rest["aria-describedby"],
    defaults: defaults(),
    filled: chosen !== null,
  });
  const field = new FieldState({
    component: "SegmentedControl",
    uid,
    kind: () => "plain",
    labelable: false,
    input: () => fieldInput,
  });

  function segments(): HTMLButtonElement[] {
    return [...(bar?.querySelectorAll<HTMLButtonElement>(":scope > [role='radio']") ?? [])];
  }

  function segmentAt(index: number): HTMLButtonElement | undefined {
    return index === -1 ? undefined : segments().at(index);
  }

  // One tab stop: the segment focus is on, else the chosen one, else the first that is enabled.
  function isTabStop(index: number): boolean {
    if (active !== -1) return index === active;
    return index === (chosenIndex === -1 ? firstEnabled(items) : chosenIndex);
  }

  function choose(item: CollectionItem<V, O>): void {
    if (item.key === chosen || item.disabled || field.readonly) return;
    value = item.key;
    onvaluechange?.(item.key, { option: item.option });
    onvaluecommit?.(item.key, { option: item.option });
  }

  // Choosing follows focus, as in a group of radios, and both pairs of arrows move. A
  // read-only control moves focus and chooses nothing, so every choice can still be read.
  function onkeydown(event: KeyboardEvent, from: number): void {
    const rtl = getComputedStyle(event.currentTarget as Element).direction === "rtl";
    const to =
      rovingIndex(event, items, from, { orientation: "horizontal", wrap: true, rtl }) ??
      rovingIndex(event, items, from, { orientation: "vertical", wrap: true });
    if (to === undefined) return;
    event.preventDefault();
    const item = items.at(to);
    if (!item || to === from) return;
    segmentAt(to)?.focus();
    choose(item);
  }

  // The indicator follows the chosen segment. It slides there when the choice changes, and
  // only then: where a segment stands also changes with the size of the bar and of its text.
  function follow(at: number, moving: boolean): void {
    if (!bar || !indicator) return;
    placed = placeIndicator(indicator, segmentAt(at), moving);
    scrolls = overflowsAlong(bar, segments());
    const { left, right } = scrolls ? edgesOf(bar, "horizontal") : { left: false, right: false };
    if (left !== edges.left || right !== edges.right) edges = { left, right };
  }

  const watch: Attachment<HTMLElement> = (node) => {
    bar = node;
    const stop = watchScrolling(node, () => {
      untrack(() => {
        follow(chosenIndex, false);
      });
    });
    return () => {
      stop();
      bar = null;
    };
  };
  const watchKey = createAttachmentKey();

  $effect(() => {
    // A new choice and a new list of options both move it.
    const at = items.length === 0 ? -1 : chosenIndex;
    if (!bar || !indicator) return;
    untrack(() => {
      follow(at, true);
    });
  });
  // A bar that scrolls keeps the chosen segment in view, and takes the page nowhere. It is a
  // scroller only once the page has caught up with what the first look at it found.
  $effect(() => {
    const box = bar;
    const segment = scrolls ? segmentAt(chosenIndex) : undefined;
    if (!box || !segment) return;
    void tick().then(() => {
      if (segment.isConnected) revealAlong(box, segment);
    });
  });

  const resetTarget = (): V | null => (defaultValue === undefined ? mounted : defaultValue);
  // No form owns the segments: the control goes by the form it is in.
  handleChoiceReset({
    owner: () => owningForm(root, form),
    apply: () => {
      value = resetTarget();
    },
  });

  /** Moves focus to the chosen segment, or else to the first one that is enabled. */
  export function focus(): void {
    segmentAt(chosenIndex === -1 ? firstEnabled(items) : chosenIndex)?.focus();
  }

  function describedBy(item: CollectionItem<V, O>): string | undefined {
    // The control's error goes with every segment: a description on a group is not read
    // reliably when focus lands on a child.
    const own =
      item.option.description === undefined
        ? undefined
        : `${choiceId(field.id, item.index)}-description`;
    return (
      [own, field.errors.length > 0 ? field.errorId : undefined].filter(Boolean).join(" ") ||
      undefined
    );
  }

  $effect(() => {
    if (!DEV) return;
    if (collection.sections.some((section) => section.label !== undefined)) {
      console.warn(
        "[@privaty/ui] SegmentedControl: groups in options are not shown. Their options are " +
          "used as one list.",
      );
    }
    const bare = iconOnly && !option ? items.find((item) => item.option.icon === undefined) : null;
    if (bare) {
      console.warn(
        `[@privaty/ui] SegmentedControl: iconOnly, and the option "${bare.option.label}" has ` +
          "no icon. It keeps its label.",
      );
    }
  });
</script>

{#snippet control()}
  <span
    bind:this={indicator}
    data-ui="segmented-control.indicator"
    aria-hidden="true"
    class={recipe.part("indicator", classes?.indicator)}
  ></span>
  {#each items as item (item.key)}
    {@const selected = item.index === chosenIndex}
    {@const bare = iconOnly && (option !== undefined || item.option.icon !== undefined)}
    <!-- A disabled option is not natively disabled: it stays what a screen reader finds, and
         can be the value shown. It refuses the press, which would focus it. -->
    <button
      type="button"
      role="radio"
      data-ui="segmented-control.segment"
      id={choiceId(field.id, item.index)}
      tabindex={isTabStop(item.index) ? 0 : -1}
      aria-checked={selected}
      aria-disabled={item.disabled ? true : undefined}
      aria-describedby={describedBy(item)}
      data-icon-only={bare ? "" : undefined}
      {...field.choiceState}
      class={pressable.root(undefined, recipe.part("segment", classes?.segment))}
      onmousedown={(event) => {
        if (item.disabled) event.preventDefault();
      }}
      onclick={() => {
        choose(item);
      }}
      onkeydown={(event) => {
        onkeydown(event, item.index);
      }}
      onfocus={() => {
        active = item.index;
      }}
      onblur={() => {
        active = -1;
      }}
      {@attach bare && tooltip(item.option.label, { relation: "none" })}
    >
      {#if option}
        {@render option({
          option: item.option,
          selected,
          disabled: item.disabled || field.disabled,
        })}
        {#if bare}<span class="sr-only">{item.option.label}</span>{/if}
      {:else}
        {#if item.option.icon}
          <span
            data-ui="segmented-control.segment-icon"
            class={recipe.part("segmentIcon", classes?.segmentIcon)}
          >
            <Icon icon={item.option.icon} />
          </span>
        {/if}
        <span
          data-ui="segmented-control.segment-label"
          class={recipe.part("segmentLabel", classes?.segmentLabel)}
        >
          {item.option.label}
        </span>
      {/if}
    </button>
    {#if item.option.description !== undefined}
      <span id="{choiceId(field.id, item.index)}-description" hidden>
        {item.option.description}
      </span>
    {/if}
  {/each}
{/snippet}

<!-- The group itself can be focused from script, by the field's id, and passes focus on. -->
<FieldFrame
  name="segmented-control"
  {field}
  {recipe}
  class={className}
  {classes}
  attributes={{
    ...rest,
    role: "radiogroup",
    tabindex: -1,
    ...field.groupProps,
    "aria-required": field.required ? true : undefined,
    "aria-invalid": field.invalid ? true : undefined,
    "aria-readonly": field.readonly ? true : undefined,
    "aria-disabled": field.disabled ? true : undefined,
    "data-orientation": "horizontal",
    "data-indicator": placed ? "" : undefined,
    onfocus: (event: FocusEvent & { currentTarget: HTMLDivElement }) => {
      onfocus?.(event);
      if (event.target === event.currentTarget) focus();
    },
  }}
  controlAttributes={{
    "data-scrolls": scrolls ? "" : undefined,
    "data-shadows": scrolls ? "" : undefined,
    "data-overflow-left": edges.left ? "" : undefined,
    "data-overflow-right": edges.right ? "" : undefined,
    [watchKey]: watch,
  }}
  {control}
  submit={{ name, value: chosen === null ? "" : String(chosen), form }}
  bind:ref={
    () => root,
    (node) => {
      root = node;
      ref = node;
    }
  }
/>
