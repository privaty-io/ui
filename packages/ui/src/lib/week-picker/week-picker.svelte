<script lang="ts">
  import { getUiConfig } from "../config/context.svelte.js";
  import { useDefaults } from "../config/use-defaults.js";
  import CalendarPicker from "../picker/calendar-picker.svelte";
  import { useRecipe } from "../recipes/use-recipe.js";
  import { fieldRecipe, weekPickerRecipe } from "../theme/recipes.js";
  import { weekPickerDefaultable, type WeekPickerProps } from "./types.js";

  let {
    value = $bindable(),
    open = $bindable(),
    visibleMonth = $bindable(),
    ref = $bindable(),
    ...rest
  }: WeekPickerProps = $props();

  const config = getUiConfig();
  const defaults = useDefaults("WeekPicker", weekPickerDefaultable);
  const recipe = useRecipe(fieldRecipe, weekPickerRecipe);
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
    mode: "week",
    name: "week-picker",
    component: "WeekPicker",
    recipe,
    defaults,
    labels: () => config.labels.weekPicker,
  }}
/>
