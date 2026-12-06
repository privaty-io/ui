<script lang="ts" generics="E">
  import { onMount, untrack } from "svelte";
  import ChoiceList from "../collection/choice-list.svelte";
  import { choiceId, type ChoiceMarkArgs } from "../collection/choice.js";
  import { firstEnabled, lastEnabled, stepFrom } from "../collection/navigation.js";
  import { type CollectionItem, normalizeOptions } from "../collection/options.js";
  import type { OptionOf, OptionValueOf } from "../collection/types.js";
  import { useDefaults } from "../config/use-defaults.js";
  import FieldFrame from "../field/field-frame.svelte";
  import { FieldState } from "../field/field-state.svelte.js";
  import { handleChoiceReset, owningForm } from "../field/form-reset.svelte.js";
  import { checkedEarly } from "../field/target.js";
  import { useRecipe } from "../recipes/use-recipe.js";
  import { fieldRecipe, radioGroupRecipe } from "../theme/recipes.js";
  import type { RadioGroupProps } from "./types.js";

  type V = OptionValueOf<E>;
  type O = OptionOf<E>;

  let {
    options,
    value = $bindable(),
    defaultValue,
    orientation: orientationProp,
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
  }: RadioGroupProps<E> = $props();

  const uid = $props.id();
  const defaults = useDefaults("RadioGroup", ["labelPlacement", "size", "orientation"]);
  const recipe = useRecipe(fieldRecipe, radioGroupRecipe);
  let root = $state<HTMLDivElement | null>(null);

  const orientation = $derived(orientationProp ?? defaults()?.orientation ?? "vertical");
  const collection = $derived(normalizeOptions(options, "RadioGroup"));
  const items = $derived(collection.items);
  const chosen = $derived(value ?? null);
  const chosenIndex = $derived(items.findIndex((item) => item.key === chosen));
  const mounted = untrack(() => chosen);

  // Where focus is, while it is in the group: the one item that Tab then stops at.
  let active = $state(-1);
  // Until the component has mounted the radios are the browser's: one name for the group, and
  // no tab index. In the markup a server sent they then exclude each other, the browser picks
  // the tab stop and its arrow keys move the choice, with no script there to do any of it.
  let ours = $state(false);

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
    component: "RadioGroup",
    uid,
    kind: () => "plain",
    labelable: false,
    input: () => fieldInput,
  });

  function inputs(): HTMLInputElement[] {
    return [...(root?.querySelectorAll<HTMLInputElement>('[data-ui="radio-group.input"]') ?? [])];
  }

  // The group is one tab stop: the item focus is on, else the chosen one, else the first
  // enabled one going forward and the last one going back.
  function isTabStop(index: number): boolean {
    if (active !== -1) return index === active;
    if (chosenIndex !== -1) return index === chosenIndex;
    return index === firstEnabled(items) || index === lastEnabled(items);
  }

  // The prop is the source of truth. A radio checks itself the moment it is pressed, and with
  // a name of its own nothing unchecks the others: every one is written from `value`.
  function show(): void {
    for (const [index, input] of inputs().entries()) {
      input.checked = index === chosenIndex;
    }
  }

  function choose(item: CollectionItem<V, O>): void {
    if (item.key !== chosen) {
      value = item.key;
      onvaluechange?.(item.key, { option: item.option });
      onvaluecommit?.(item.key, { option: item.option });
    }
    show();
  }

  // Movement is the library's and not the browser's, which goes by `name`: disabled options
  // are skipped, the ends wrap, and a read-only group moves focus without choosing.
  const moves: Record<string, (from: number) => number> = {
    ArrowDown: (from) => stepFrom(items, from, 1, true),
    ArrowRight: (from) => stepFrom(items, from, 1, true),
    ArrowUp: (from) => stepFrom(items, from, -1, true),
    ArrowLeft: (from) => stepFrom(items, from, -1, true),
    Home: () => firstEnabled(items),
    End: () => lastEnabled(items),
  };

  function onkeydown(event: KeyboardEvent, from: number): void {
    const move = moves[event.key];
    // Shift is no modifier here: Firefox acts on an arrow key with Shift held as well, and
    // chooses the radio that focus is on.
    if (!move || event.altKey || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    const to = move(from);
    const item = items[to];
    if (!item || to === from) return;
    inputs()[to]?.focus();
    if (!field.readonly) choose(item);
  }

  // A radio the user pressed in the server's markup, before the page hydrated, is the choice.
  // No script was there to uncheck the one chosen before, or to refuse the press in a group
  // that takes none: `show` puts both right.
  // svelte-ignore state_referenced_locally (the id it starts with is where the server put it)
  const early = untrack(() =>
    field.readonly
      ? undefined
      : items.findLast(
          (item) => !item.disabled && checkedEarly(uid, choiceId(id ?? uid, item.index)) === true,
        ),
  );
  onMount(() => {
    show();
    ours = true;
  });
  if (early && early.key !== mounted) {
    value = early.key;
    onMount(() => {
      onvaluechange?.(early.key, { option: early.option });
      onvaluecommit?.(early.key, { option: early.option });
    });
  }

  const resetTarget = (): V | null => (defaultValue === undefined ? mounted : defaultValue);
  // No form owns the radios, so a reset leaves them alone: the group goes by the form it is in.
  handleChoiceReset({
    owner: () => owningForm(root, form),
    apply: () => {
      value = resetTarget();
      show();
    },
  });

  /** Moves focus to the chosen option, or else to the first one that is enabled. */
  export function focus(): void {
    inputs()[chosenIndex === -1 ? firstEnabled(items) : chosenIndex]?.focus();
  }

  function describedBy(own: string | undefined): string | undefined {
    // The group's error goes with every radio: a description on a group is not read reliably
    // when focus lands on a child.
    return (
      [own, field.errors.length > 0 ? field.errorId : undefined].filter(Boolean).join(" ") ||
      undefined
    );
  }
</script>

{#snippet mark({ item, id: inputId, labelledBy, describedBy: own }: ChoiceMarkArgs<V, O>)}
  <!-- Once the component has mounted every radio has a name of its own, which makes it a
       group of one to the browser, and tabbing and movement are the library's. Without a name
       WebKit takes every radio on the page for one group: Tab passes over the next RadioGroup,
       and its own arrow keys cross into it. With one name for the group the browsers decide
       the tab stop, and Firefox then reaches no option of a group with nothing chosen and a
       disabled first option, which has a tab index of -1 from us. Before it has mounted that
       is what the radios have all the same, one name and no tab index: the browser's group is
       better than none. A `form` that names no form keeps the names out of every submission;
       the hidden input is what submits. A browser does not count radios that share no name,
       so the position is given. A disabled option is not natively disabled, so that it can
       still be the value shown. -->
  <input
    type="radio"
    data-ui="radio-group.input"
    id={inputId}
    name={ours ? `${uid}-${item.index}` : uid}
    form=""
    tabindex={ours ? (isTabStop(item.index) ? 0 : -1) : undefined}
    aria-labelledby={labelledBy}
    aria-describedby={describedBy(own)}
    aria-posinset={item.index + 1}
    aria-setsize={items.length}
    aria-disabled={item.disabled ? true : undefined}
    {...field.choiceState}
    checked={item.index === chosenIndex}
    class={recipe.part("input", classes?.input)}
    onclick={(event) => {
      if (field.readonly || item.disabled) event.preventDefault();
    }}
    onchange={() => {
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
  />
  <span
    data-ui="radio-group.radio"
    data-choice-mark=""
    aria-hidden="true"
    class={recipe.part("radio", classes?.radio)}
  >
    <span data-ui="radio-group.indicator" class={recipe.part("indicator", classes?.indicator)}
    ></span>
  </span>
{/snippet}

{#snippet control()}
  <ChoiceList
    name="radio-group"
    id={field.id}
    sections={collection.sections}
    part={recipe.part}
    {classes}
    selected={(item) => item.index === chosenIndex}
    disabled={(item) => item.disabled || field.disabled}
    {option}
    {mark}
  />
{/snippet}

<!-- The group itself can be focused from script, by the field's id, and passes focus on. -->
<FieldFrame
  name="radio-group"
  {field}
  {recipe}
  class={className}
  {classes}
  axes={{ orientation }}
  attributes={{
    ...rest,
    role: "radiogroup",
    tabindex: -1,
    ...field.groupProps,
    "aria-required": field.required ? true : undefined,
    "aria-invalid": field.invalid ? true : undefined,
    "aria-readonly": field.readonly ? true : undefined,
    "data-orientation": orientation,
    onfocus: (event: FocusEvent & { currentTarget: HTMLDivElement }) => {
      onfocus?.(event);
      if (event.target === event.currentTarget) focus();
    },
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
