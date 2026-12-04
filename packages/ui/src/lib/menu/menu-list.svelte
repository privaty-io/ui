<!-- Internal. The element with the menu role, of a menu and of each of its submenus. What is
     rendered in it belongs to its level. It is a tab stop itself only while no row is. -->
<script lang="ts">
  import type { Attachment } from "svelte/attachments";
  import { useRecipe } from "../recipes/use-recipe.js";
  import { menuRecipe } from "../theme/recipes.js";
  import type { MenuListProps } from "./internal.js";
  import { setLevel } from "./menu-root.svelte.js";

  const {
    level,
    hidden = false,
    labelledBy,
    label,
    class: className,
    children,
  }: MenuListProps = $props();

  const recipe = useRecipe(menuRecipe);
  // A list is rendered for one level, for as long as it is there.
  setLevel((() => level)());

  const hold: Attachment<HTMLElement> = (node) => {
    level.list = node;
    return () => {
      if (level.list === node) level.list = null;
    };
  };
</script>

<div
  id={level.id}
  role="menu"
  aria-labelledby={label === undefined ? labelledBy : undefined}
  aria-label={label}
  tabindex={level.active === null ? 0 : undefined}
  data-ui="menu.list"
  data-sheet={level.root.sheet ? "" : undefined}
  data-keyboard={level.keyboard ? "" : undefined}
  {hidden}
  class={recipe.part("list", className)}
  onkeydown={level.key}
  onfocusin={level.focused}
  onmousedown={level.pressed}
  onpointermove={level.moved}
  {@attach hold}
>
  {@render children()}
</div>
