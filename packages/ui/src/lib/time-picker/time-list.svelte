<!-- Internal. The list of times in a time picker's popup. Focus is on its rows: the segments
     of the field are spinbuttons, and cannot say which row of a list is the active one. -->
<script lang="ts">
  import type { ClassValue } from "svelte/elements";
  import { pageFrom } from "../collection/navigation.js";
  import { rovingIndex } from "../collection/roving.js";
  import { Typeahead, typesCharacter } from "../collection/typeahead.js";
  import { getUiConfig } from "../config/context.svelte.js";
  import { focusQuietly, usingKeyboard } from "../focus-scope/focus.js";
  import Icon from "../icon/icon.svelte";
  import { revealIn } from "../layers/keyboard.js";
  import { useRecipe } from "../recipes/use-recipe.js";
  import { itemRecipe } from "../theme/recipes.js";
  import type { Size } from "../types.js";
  import type { TimeOption, TimePickerClasses } from "./types.js";

  interface Props {
    id: string;
    times: readonly TimeOption[];
    /** The time that is chosen, if it is one of the list. */
    value: string | null | undefined;
    /** The index of the row the keyboard is on: the one tab stop. */
    active: number;
    onmove: (index: number) => void;
    onchoose: (time: string) => void;
    labelledBy?: string;
    label?: string;
    size: Size | undefined;
    sheet: boolean;
    recipe: {
      part: (part: "listbox" | "option" | "optionCheck", instance?: ClassValue | null) => string;
    };
    classes?: TimePickerClasses;
  }

  const {
    id,
    times,
    value,
    active,
    onmove,
    onchoose,
    labelledBy,
    label,
    size,
    sheet,
    recipe,
    classes,
  }: Props = $props();

  const config = getUiConfig();
  const item = useRecipe(itemRecipe);
  const typeahead = new Typeahead();
  let list = $state<HTMLElement | null>(null);
  // Whether a key put the active row where it is: only then does it show a ring.
  let keyboard = $state(false);
  let pointer: { x: number; y: number } | undefined;

  const rows = $derived(times.map((time) => ({ text: time.text, disabled: false })));

  function indexOf(target: EventTarget | null): number {
    const row = target instanceof Element ? target.closest<HTMLElement>("[data-index]") : null;
    return row ? Number(row.dataset.index) : -1;
  }

  function go(index: number, byKey: boolean): void {
    const row = list?.querySelector<HTMLElement>(`[data-index="${String(index)}"]`);
    if (!row) return;
    keyboard = byKey;
    onmove(index);
    focusQuietly(row);
    const surface = row.closest<HTMLElement>("[popover]");
    // A pointer is on the row already. Under it the list stays where it is.
    if (byKey && surface) revealIn(surface, row);
  }

  function next(event: KeyboardEvent): number | undefined {
    if (event.key === "PageDown") return pageFrom(rows, active, 1);
    if (event.key === "PageUp") return pageFrom(rows, active, -1);
    if (!typesCharacter(event)) {
      return rovingIndex(event, rows, active, { orientation: "vertical", wrap: false });
    }
    const found = typeahead.type(event.key, rows, active);
    return found === -1 ? undefined : found;
  }

  function key(event: KeyboardEvent): void {
    // A space belongs to what is being typed: "2:30 pm".
    const chooses = event.key === "Enter" || (event.key === " " && !typeahead.typing());
    const time = chooses ? times.at(indexOf(event.target)) : undefined;
    if (chooses) event.preventDefault();
    if (time) onchoose(time.value);
    if (chooses) return;
    const index = next(event);
    if (index === undefined) return;
    event.preventDefault();
    go(index, true);
  }

  function moved(event: PointerEvent): void {
    const from = pointer;
    pointer = { x: event.clientX, y: event.clientY };
    // A finger does not hover. Neither does a pointer the list opened under, or one that rests
    // while the list scrolls under it: the first place it is seen at is no move.
    if (event.pointerType === "touch" || !from) return;
    if (from.x === pointer.x && from.y === pointer.y) return;
    const index = indexOf(event.target);
    if (index !== -1 && index !== active) go(index, false);
  }
</script>

<!-- svelte-ignore a11y_no_noninteractive_element_interactions, a11y_interactive_supports_focus
     (what every row does is listened for here; the rows are options, and the tab stop is the
     one the keyboard is on) -->
<div
  bind:this={list}
  {id}
  data-ui="time-picker.listbox"
  role="listbox"
  aria-labelledby={label === undefined ? labelledBy : undefined}
  aria-label={label}
  data-sheet={sheet ? "" : undefined}
  data-keyboard={keyboard ? "" : undefined}
  class={recipe.part("listbox", classes?.listbox)}
  onkeydown={key}
  onpointermove={moved}
  onclick={(event) => {
    const time = times.at(indexOf(event.target));
    if (time && indexOf(event.target) !== -1) onchoose(time.value);
  }}
  onfocusin={(event) => {
    // Focus came in from outside: it shows a ring if a key brought it.
    const from = event.relatedTarget;
    if (!(from instanceof Node) || !event.currentTarget.contains(from)) keyboard = usingKeyboard();
  }}
>
  {#each times as time, index (time.value)}
    {@const chosen = time.value === value}
    <div
      data-ui="time-picker.option"
      role="option"
      id="{id}-{index}"
      aria-selected={chosen}
      tabindex={index === active ? 0 : -1}
      data-index={index}
      data-active={index === active ? "" : undefined}
      data-roomy={sheet ? "" : undefined}
      class={item.root({ size }, recipe.part("option", classes?.option))}
    >
      <span
        data-ui="time-picker.option-check"
        data-checked={chosen ? "" : undefined}
        aria-hidden="true"
        class={item.part("indicator", recipe.part("optionCheck", classes?.optionCheck))}
      >
        {#if chosen}<Icon icon={config.icons.check} />{/if}
      </span>
      <span class={item.part("label")}>{time.text}</span>
    </div>
  {/each}
</div>
