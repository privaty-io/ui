<!-- Internal. What stands in the box of a control that is typed in segments, around the
     segments themselves: its leading and trailing content, and its clear button. -->
<script lang="ts">
  import type { Snippet } from "svelte";
  import type { ClassValue } from "svelte/elements";
  import ControlButton from "../field/control-button.svelte";
  import Icon from "../icon/icon.svelte";
  import { useRecipe } from "../recipes/use-recipe.js";
  import { controlRecipe } from "../theme/recipes.js";
  import type { IconSource } from "../types.js";

  type Part = "leading" | "trailing" | "clear";

  interface Props {
    /** The `data-ui` name of the control: `date-input`. */
    name: string;
    part: (part: Part, instance?: ClassValue | null) => string;
    classes?: Partial<Record<Part, ClassValue | null>>;
    icon?: IconSource;
    leading?: Snippet;
    trailing?: Snippet;
    /** The segments. */
    children: Snippet;
    /** The name of the clear button, while there is something to clear. */
    clear?: string;
    onclear: () => void;
    /** The control's own buttons, after the clear button. */
    buttons?: Snippet;
  }

  const { name, part, classes, icon, leading, trailing, children, clear, onclear, buttons }: Props =
    $props();

  const box = useRecipe(controlRecipe);
</script>

{#if leading || icon}
  <span
    data-ui="{name}.leading"
    data-icon={leading ? undefined : ""}
    class={box.part("leading", part("leading", classes?.leading))}
  >
    {#if leading}{@render leading()}{:else if icon}<Icon {icon} />{/if}
  </span>
{/if}
{@render children()}
{#if trailing}
  <span data-ui="{name}.trailing" class={box.part("trailing", part("trailing", classes?.trailing))}>
    {@render trailing()}
  </span>
{/if}
{#if clear !== undefined}
  <!-- Not a tab stop: with a keyboard, a segment is cleared by deleting it. -->
  <ControlButton
    name="{name}.clear"
    icon="close"
    tabindex={-1}
    aria-label={clear}
    class={part("clear", classes?.clear)}
    onclick={onclear}
  />
{/if}
{#if buttons}{@render buttons()}{/if}
