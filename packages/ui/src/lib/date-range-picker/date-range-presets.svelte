<!-- Internal. The named ranges of a range picker: a column of buttons beside its calendar,
     and in a sheet a row over it. -->
<script lang="ts">
  import type { ClassValue } from "svelte/elements";
  import type { DateRange, IsoDate } from "../dates/types.js";
  import { useRecipe } from "../recipes/use-recipe.js";
  import { itemRecipe } from "../theme/recipes.js";
  import type { Size } from "../types.js";
  import type { DateRangePickerClasses, DateRangePreset } from "./types.js";

  interface Props {
    presets: readonly DateRangePreset[];
    /** The value, to say which preset it is. */
    range: DateRange;
    /** The day a preset that is a function is asked about. Unknown until the page has mounted. */
    today: IsoDate | undefined;
    min?: IsoDate;
    max?: IsoDate;
    /** The size of the field, where it has one of its own. */
    size: Size | undefined;
    sheet: boolean;
    /** The name of the group. */
    label: string;
    recipe: { part: (part: "presets" | "preset", instance?: ClassValue | null) => string };
    classes?: DateRangePickerClasses;
    onchoose: (range: DateRange) => void;
  }

  const { presets, range, today, min, max, size, sheet, label, recipe, classes, onchoose }: Props =
    $props();

  const item = useRecipe(itemRecipe);

  const offered = $derived(
    presets.map((preset) => {
      const made = typeof preset.range === "function" ? preset.range : undefined;
      const fixed = typeof preset.range === "function" ? undefined : preset.range;
      const span = fixed ?? (today === undefined ? undefined : made?.(today));
      const { start = null, end = null } = span ?? {};
      const outside =
        (min !== undefined && start !== null && start < min) ||
        (max !== undefined && end !== null && end > max);
      return {
        label: preset.label,
        span,
        disabled: span === undefined || outside,
        current: start !== null && start === range.start && end === range.end,
      };
    }),
  );
</script>

<div
  data-ui="date-range-picker.presets"
  role="group"
  aria-label={label}
  data-sheet={sheet ? "" : undefined}
  class={recipe.part("presets", classes?.presets)}
>
  {#each offered as preset (preset.label)}
    <button
      type="button"
      data-ui="date-range-picker.preset"
      data-roomy={sheet ? "" : undefined}
      aria-current={preset.current ? "true" : undefined}
      disabled={preset.disabled}
      class={item.root({ size }, recipe.part("preset", classes?.preset))}
      onclick={() => {
        if (preset.span) onchoose(preset.span);
      }}
    >
      {preset.label}
    </button>
  {/each}
</div>
