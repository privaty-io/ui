<!-- Internal. A button built into a box: clear, reveal, a stepper. A press with the pointer
     never takes focus, so an input that has it does not blur and goes on taking text. -->
<script lang="ts">
  import type { Snippet } from "svelte";
  import type { ClassValue, HTMLButtonAttributes } from "svelte/elements";
  import type { IconName } from "../config/types.js";
  import Icon from "../icon/icon.svelte";
  import { useRecipe } from "../recipes/use-recipe.js";
  import { controlRecipe, pressableRecipe } from "../theme/recipes.js";
  import type { IconSource } from "../types.js";

  interface Props extends Omit<HTMLButtonAttributes, "class" | "children" | "type"> {
    /** The `data-ui` name: `text-input.clear`. */
    name: string;
    icon?: IconSource | IconName;
    /** In place of the icon: a button that shows one icon or another. */
    children?: Snippet;
    /** The classes of the control's own part. */
    class?: ClassValue | null;
  }

  const { name, icon, children, class: className, onmousedown, ...rest }: Props = $props();

  const box = useRecipe(controlRecipe);
  const pressable = useRecipe(pressableRecipe);
</script>

<button
  type="button"
  data-ui={name}
  data-control-button=""
  {...rest}
  class={pressable.root(undefined, box.part("button", className))}
  onmousedown={(event) => {
    onmousedown?.(event);
    event.preventDefault();
  }}
>
  {#if children}{@render children()}{:else if icon}<Icon {icon} />{/if}
</button>
