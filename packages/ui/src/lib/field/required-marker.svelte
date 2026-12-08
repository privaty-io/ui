<!-- The marker a required field has in its label, and the word for it for a screen reader,
     for what says that something is required and is no field: the header of a table's
     column. It follows no policy: ask `getFieldContext()` whether a marker is shown here. -->
<script lang="ts">
  import { getUiConfig } from "../config/context.svelte.js";
  import { useRecipe } from "../recipes/use-recipe.js";
  import { fieldRecipe } from "../theme/recipes.js";

  const config = getUiConfig();
  const recipe = useRecipe(fieldRecipe);
</script>

<span data-ui="field.marker" aria-hidden="true" class={recipe.part("marker")}
  >{config.labels.field.required}</span
><span data-ui="field.required-text" class="sr-only">{" "}{config.labels.field.requiredText}</span>
