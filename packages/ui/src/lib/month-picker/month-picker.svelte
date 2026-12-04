<script lang="ts">
  import { getUiConfig } from "../config/context.svelte.js";
  import { useDefaults } from "../config/use-defaults.js";
  import CalendarPicker from "../picker/calendar-picker.svelte";
  import { useRecipe } from "../recipes/use-recipe.js";
  import { fieldRecipe, monthPickerRecipe } from "../theme/recipes.js";
  import { monthPickerDefaultable, type MonthPickerProps } from "./types.js";

  let {
    value = $bindable(),
    open = $bindable(),
    visibleMonth = $bindable(),
    ref = $bindable(),
    ...rest
  }: MonthPickerProps = $props();

  const config = getUiConfig();
  const defaults = useDefaults("MonthPicker", monthPickerDefaultable);
  const recipe = useRecipe(fieldRecipe, monthPickerRecipe);
  let picker = $state<{ focus: () => void }>();

  /** Moves focus to the first empty segment, or to the first. */
  export function focus(): void {
    picker?.focus();
  }
</script>

<CalendarPicker
  bind:this={picker}
  bind:value
  bind:open
  bind:visibleMonth
  bind:ref
  {...rest}
  setup={{
    mode: "month",
    name: "month-picker",
    component: "MonthPicker",
    recipe,
    defaults,
    labels: () => config.labels.monthPicker,
  }}
/>
