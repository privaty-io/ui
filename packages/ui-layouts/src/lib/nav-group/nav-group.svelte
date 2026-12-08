<script lang="ts">
  import { useRecipe } from "@privaty/ui/recipes";
  import Content from "../internal/content.svelte";
  import { warn } from "../internal/warn.js";
  import { navScope } from "../nav/context.js";
  import { usePass } from "../nav/pass.js";
  import { navGroupRecipe } from "../theme/recipes.js";
  import type { NavGroupProps } from "./types.js";

  let {
    label,
    children,
    class: className,
    classes,
    ref = $bindable(),
    ...rest
  }: NavGroupProps = $props();

  const uid = $props.id();
  const recipe = useRecipe(navGroupRecipe);
  const scope = navScope();
  const surveyed = usePass()?.kind === "survey";

  const orientation = $derived(scope.orientation ?? (scope.inHeader ? "horizontal" : "vertical"));
  const labelId = $derived(`${rest.id ?? uid}-label`);

  if (!surveyed) {
    $effect(() => {
      if (orientation !== "horizontal") return;
      warn(
        "NavGroup",
        "a group in a horizontal list has no form yet. Its items stand in the row as if they " +
          "were in no group.",
      );
    });
  }
</script>

<!-- In the list's first run the items say what they are, and nothing is drawn. -->
{#if surveyed || orientation === "horizontal"}
  {@render children()}
{:else}
  <li
    data-ui="nav-group"
    {...rest}
    bind:this={ref}
    data-collapsed={scope.collapsed ? "" : undefined}
    class={recipe.root(undefined, className)}
  >
    <div data-ui="nav-group.label" id={labelId} class={recipe.part("label", classes?.label)}>
      <Content value={label} />
    </div>
    <ul
      data-ui="nav-group.list"
      aria-labelledby={labelId}
      class={recipe.part("list", classes?.list)}
    >
      {@render children()}
    </ul>
  </li>
{/if}
