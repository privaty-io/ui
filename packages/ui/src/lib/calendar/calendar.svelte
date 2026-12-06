<script lang="ts" generics="M extends CalendarMode = 'date'">
  import { BROWSER, DEV } from "esm-env";
  import { onMount, untrack } from "svelte";
  import type { Attachment } from "svelte/attachments";
  import { useDefaults } from "../config/use-defaults.js";
  import type { IsoMonth } from "../dates/types.js";
  import FieldFrame from "../field/field-frame.svelte";
  import { FieldState } from "../field/field-state.svelte.js";
  import { handleChoiceReset, owningForm } from "../field/form-reset.svelte.js";
  import { useRecipe } from "../recipes/use-recipe.js";
  import { calendarRecipe, fieldRecipe } from "../theme/recipes.js";
  import CalendarPanel from "./calendar-panel.svelte";
  import { CalendarState, type CalendarValue } from "./calendar-state.svelte.js";
  import { watchRoom } from "./room.js";
  import { isOpen, rangeOf } from "./selection.js";
  import type { CalendarMode, CalendarProps, CalendarValues } from "./types.js";

  let {
    mode: modeProp,
    value = $bindable(),
    defaultValue,
    visibleMonth = $bindable(),
    months,
    min,
    max,
    isDateDisabled,
    weekNumbers,
    fixedWeeks,
    firstDayOfWeek,
    today,
    name,
    startName,
    endName,
    form,
    day,
    onvaluechange,
    onvaluecommit,
    onvisiblemonthchange,
    onfocus,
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
    ...rest
  }: CalendarProps<M> = $props();

  const uid = $props.id();
  const defaults = useDefaults("Calendar", [
    "labelPlacement",
    "size",
    "months",
    "weekNumbers",
    "fixedWeeks",
    "firstDayOfWeek",
  ]);
  const recipe = useRecipe(fieldRecipe, calendarRecipe);
  // svelte-ignore state_referenced_locally (a calendar keeps the mode it was created with)
  const mode: CalendarMode = modeProp ?? "date";
  let root = $state<HTMLDivElement | null>(null);
  let panel = $state<{ focus: () => void }>();
  // Whether two months fit beside each other. A server cannot tell, and draws what was asked.
  let roomy = $state(true);

  const range = $derived(mode === "range" ? rangeOf(value) : null);
  const filled = $derived(range ? range.start !== null || range.end !== null : Boolean(value));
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
    filled,
  });
  const field = new FieldState({
    component: "Calendar",
    uid,
    kind: () => "plain",
    labelable: false,
    requiredInName: true,
    input: () => fieldInput,
  });

  // What the state made is a value of the mode it was made in.
  function fits(next: CalendarValue): next is CalendarValues[M] {
    return (mode === "range") === (typeof next === "object" && next !== null);
  }

  // The month the server drew, where it drew one: its today may be another day than this one's.
  // svelte-ignore state_referenced_locally (the id it starts with is where the server put it)
  const rendered: IsoMonth | undefined = BROWSER
    ? document.querySelector<HTMLElement>(`[data-field="${CSS.escape(uid)}"]`)?.dataset.view
    : undefined;

  const calendar = new CalendarState({
    mode,
    value: () => value,
    change: (next, complete) => {
      if (!fits(next)) return;
      value = next;
      onvaluechange?.(next, {});
      if (complete) onvaluecommit?.(next, {});
    },
    view: () => visibleMonth,
    writeView: (month, byUser) => {
      visibleMonth = month;
      if (byUser) onvisiblemonthchange?.(month, {});
    },
    months: () => (roomy ? (months ?? defaults()?.months ?? 1) : 1),
    min: () => min,
    max: () => max,
    isDateDisabled: () => isDateDisabled,
    firstDayOfWeek: () => firstDayOfWeek ?? defaults()?.firstDayOfWeek,
    today: () => today,
    disabled: () => field.disabled,
    readonly: () => field.readonly,
    rendered,
  });
  onMount(() => {
    calendar.mount();
  });

  const mounted = untrack(() => value);
  handleChoiceReset({
    owner: () => owningForm(root, form),
    apply: () => {
      value = defaultValue === undefined ? mounted : defaultValue;
    },
  });

  const submit = $derived(
    range
      ? [
          { name: startName, value: range.start ?? "", form },
          { name: endName, value: range.end ?? "", form },
        ]
      : { name, value: typeof value === "string" ? value : "", form },
  );

  $effect(() => {
    if (!DEV) return;
    for (const bound of calendar.bounds.malformed) {
      console.warn(`[@privaty/ui] Calendar: \`${bound}\` is no value of its mode, and is ignored.`);
    }
    if (mode === "range" && name !== undefined) {
      console.warn("[@privaty/ui] Calendar: a range is submitted by `startName` and `endName`.");
    }
  });

  const ruler: Attachment<HTMLElement> = (node) =>
    watchRoom(node, weekNumbers ?? defaults()?.weekNumbers ?? false, (room) => {
      roomy = room;
    });

  /** Moves focus to the cell the keyboard is on. */
  export function focus(): void {
    panel?.focus();
  }
</script>

{#snippet control()}
  <CalendarPanel
    bind:this={panel}
    {calendar}
    part={recipe.part}
    {classes}
    size={field.size}
    weekNumbers={mode === "week" || (weekNumbers ?? defaults()?.weekNumbers ?? false)}
    fixedWeeks={fixedWeeks ?? defaults()?.fixedWeeks ?? true}
    {day}
    describedBy={field.errors.length > 0 ? field.errorId : undefined}
  />
{/snippet}

<!-- As wide as the field, whatever the panel is: it says how much room there is for months. -->
{#snippet aside()}
  <div
    data-ui="calendar.ruler"
    aria-hidden="true"
    class="pointer-events-none absolute inset-x-0 top-0 h-0"
    {@attach ruler}
  ></div>
{/snippet}

<FieldFrame
  name="calendar"
  {field}
  {recipe}
  class={className}
  {classes}
  attributes={{
    "data-mode": mode,
    "data-view": calendar.view,
    "data-open-range": range && isOpen(range) ? "" : undefined,
  }}
  controlAttributes={{
    ...rest,
    role: "group",
    // The target of a field takes focus from a script, and passes it on to the cell.
    tabindex: -1,
    ...field.groupProps,
    "aria-disabled": field.disabled ? true : undefined,
    onfocus: (event: FocusEvent & { currentTarget: HTMLDivElement }) => {
      onfocus?.(event);
      if (event.target === event.currentTarget) focus();
    },
  }}
  {control}
  aside={(months ?? defaults()?.months) === 2 ? aside : undefined}
  {submit}
  bind:ref={
    () => root,
    (node) => {
      root = node;
      ref = node;
    }
  }
/>
