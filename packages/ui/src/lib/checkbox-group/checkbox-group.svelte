<script lang="ts" generics="E">
  import { onMount, untrack } from "svelte";
  import ChoiceList from "../collection/choice-list.svelte";
  import { choiceId, type ChoiceMarkArgs } from "../collection/choice.js";
  import { firstEnabled } from "../collection/navigation.js";
  import { type CollectionItem, normalizeOptions } from "../collection/options.js";
  import type { OptionOf, OptionValueOf } from "../collection/types.js";
  import { useDefaults } from "../config/use-defaults.js";
  import FieldFrame from "../field/field-frame.svelte";
  import { FieldState } from "../field/field-state.svelte.js";
  import { handleChoiceReset, owningForm } from "../field/form-reset.svelte.js";
  import { checkedEarly } from "../field/target.js";
  import Icon from "../icon/icon.svelte";
  import { useRecipe } from "../recipes/use-recipe.js";
  import { checkboxGroupRecipe, checkboxRecipe, fieldRecipe } from "../theme/recipes.js";
  import type { CheckboxGroupProps } from "./types.js";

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
  }: CheckboxGroupProps<E> = $props();

  const uid = $props.id();
  const defaults = useDefaults("CheckboxGroup", ["labelPlacement", "size", "orientation"]);
  const recipe = useRecipe(fieldRecipe, checkboxGroupRecipe);
  // The boxes are the ones a `Checkbox` draws, so the two cannot drift apart.
  const box = useRecipe(checkboxRecipe);
  let root = $state<HTMLDivElement | null>(null);

  const orientation = $derived(orientationProp ?? defaults()?.orientation ?? "vertical");
  const collection = $derived(normalizeOptions(options, "CheckboxGroup"));
  const chosen = $derived(value ?? []);
  const keys = $derived(new Set(chosen));
  const mounted = untrack(() => [...chosen]);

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
    filled: chosen.length > 0,
  });
  const field = new FieldState({
    component: "CheckboxGroup",
    uid,
    kind: () => "plain",
    labelable: false,
    // A plain group has no state for it, so the name says it.
    requiredInName: true,
    input: () => fieldInput,
  });

  function inputs(): HTMLInputElement[] {
    return [
      ...(root?.querySelectorAll<HTMLInputElement>('[data-ui="checkbox-group.input"]') ?? []),
    ];
  }

  // In the order of the options, whatever order they were chosen in. A value that matches no
  // option is kept, after the ones that do.
  function ordered(wanted: ReadonlySet<V>): V[] {
    const known = new Set(collection.items.map((item) => item.key));
    return [
      ...collection.items.filter((item) => wanted.has(item.key)).map((item) => item.key),
      ...chosen.filter((key) => !known.has(key)),
    ];
  }

  function withToggled(item: CollectionItem<V, O>, to: boolean): V[] {
    const wanted = new Set(chosen);
    if (to) wanted.add(item.key);
    else wanted.delete(item.key);
    return ordered(wanted);
  }

  // The prop is the source of truth: a box flips the moment it is pressed, before a binding
  // can refuse the write.
  function show(): void {
    for (const [index, input] of inputs().entries()) {
      const item = collection.items[index];
      if (item) input.checked = keys.has(item.key);
    }
  }

  function toggle(item: CollectionItem<V, O>, to: boolean): void {
    const next = withToggled(item, to);
    value = next;
    onvaluechange?.(next, { option: item.option, checked: to });
    onvaluecommit?.(next, { option: item.option, checked: to });
    show();
  }

  // A box the user toggled in the server's markup, before the page hydrated, stays as they
  // left it, and is reported once the component is in place. No script was there to refuse the
  // press on a box that takes none: `show` puts that one back.
  // svelte-ignore state_referenced_locally (the id it starts with is where the server put it)
  for (const item of untrack(() => collection.items)) {
    const early = checkedEarly(uid, choiceId(id ?? uid, item.index));
    if (early === undefined || item.disabled || untrack(() => field.readonly)) continue;
    const next = untrack(() => withToggled(item, early));
    value = next;
    onMount(() => {
      onvaluechange?.(next, { option: item.option, checked: early });
      onvaluecommit?.(next, { option: item.option, checked: early });
    });
  }

  onMount(show);

  const resetTarget = (): V[] => [...(defaultValue ?? mounted)];
  handleChoiceReset({
    inputs: () => {
      const target = new Set(resetTarget());
      return inputs().map((input, index): [HTMLInputElement, boolean] => {
        const item = collection.items[index];
        return [input, item !== undefined && target.has(item.key)];
      });
    },
    owner: () => owningForm(root, form),
    apply: () => {
      value = resetTarget();
      show();
    },
  });

  /** Moves focus to the first checked option, or else to the first one that is enabled. */
  export function focus(): void {
    const all = inputs();
    const checked = collection.items.findIndex((item) => keys.has(item.key));
    all[checked === -1 ? firstEnabled(collection.items) : checked]?.focus();
  }

  function describedBy(own: string | undefined): string | undefined {
    // The group's error goes with every box: a description on a group is not read reliably
    // when focus lands on a child, and a box that is announced as invalid needs its reason.
    return (
      [own, field.errors.length > 0 ? field.errorId : undefined].filter(Boolean).join(" ") ||
      undefined
    );
  }
</script>

{#snippet mark({ item, id: inputId, labelledBy, describedBy: own }: ChoiceMarkArgs<V, O>)}
  <!-- A disabled option is not natively disabled: it stays reachable, and its value is still
       submitted while it is in `value`. -->
  <input
    type="checkbox"
    data-ui="checkbox-group.input"
    id={inputId}
    {form}
    aria-labelledby={labelledBy}
    aria-describedby={describedBy(own)}
    aria-invalid={field.invalid ? true : undefined}
    aria-readonly={field.readonly ? true : undefined}
    aria-disabled={item.disabled ? true : undefined}
    {...field.choiceState}
    checked={keys.has(item.key)}
    class={recipe.part("input", classes?.input)}
    onclick={(event) => {
      if (field.readonly || item.disabled) event.preventDefault();
    }}
    onchange={(event) => {
      toggle(item, event.currentTarget.checked);
    }}
  />
  <span
    data-ui="checkbox-group.box"
    data-choice-mark=""
    aria-hidden="true"
    class={box.part("box", classes?.box)}
  >
    <Icon
      icon="check"
      data-ui="checkbox-group.indicator"
      class={box.part("indicator", classes?.indicator)}
    />
  </span>
{/snippet}

{#snippet control()}
  <ChoiceList
    name="checkbox-group"
    id={field.id}
    sections={collection.sections}
    part={recipe.part}
    {classes}
    selected={(item) => keys.has(item.key)}
    disabled={(item) => item.disabled || field.disabled}
    {option}
    {mark}
  />
{/snippet}

<!-- The group itself can be focused from script, by the field's id, and passes focus on. -->
<FieldFrame
  name="checkbox-group"
  {field}
  {recipe}
  class={className}
  {classes}
  axes={{ orientation }}
  attributes={{
    ...rest,
    role: "group",
    tabindex: -1,
    ...field.groupProps,
    "data-orientation": orientation,
    onfocus: (event: FocusEvent & { currentTarget: HTMLDivElement }) => {
      onfocus?.(event);
      if (event.target === event.currentTarget) focus();
    },
  }}
  {control}
  submit={{ name, value: chosen.map(String), form }}
  bind:ref={
    () => root,
    (node) => {
      root = node;
      ref = node;
    }
  }
/>
