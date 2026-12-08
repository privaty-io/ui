<script lang="ts">
  import { Icon, tooltip, Truncate } from "@privaty/ui";
  import { pressableRecipe, useDefaults, useRecipe } from "@privaty/ui/recipes";
  import { onDestroy } from "svelte";
  import type { Attachment } from "svelte/attachments";
  import { on } from "svelte/events";
  import { warn } from "../internal/warn.js";
  import { navScope } from "../nav/context.js";
  import { isRoot, matchesPath, specificity } from "../nav/match.js";
  import { usePass } from "../nav/pass.js";
  import type { NavEntry } from "../nav/roster.svelte.js";
  import { navItemRecipe } from "../theme/recipes.js";
  import type { NavItemProps } from "./types.js";

  let {
    href,
    match: matchProp,
    current: currentProp,
    icon,
    disabled = false,
    children,
    trailing,
    class: className,
    classes,
    ref = $bindable(),
    ...rest
  }: NavItemProps = $props();

  const defaults = useDefaults("NavItem", ["match"]);
  const recipe = useRecipe(navItemRecipe);
  const pressable = useRecipe(pressableRecipe);
  const scope = navScope();
  // A `NavList` goes through its entries twice, and this says which run it is.
  const pass = usePass();
  const surveyed = pass?.kind === "survey";

  const match = $derived(matchProp ?? defaults()?.match ?? "prefix");
  const entry: NavEntry = {
    get href() {
      return href;
    },
    get match() {
      return match;
    },
    get current() {
      return currentProp;
    },
  };
  if (pass && surveyed) onDestroy(pass.roster.add(entry));

  const orientation = $derived(scope.orientation ?? (scope.inHeader ? "horizontal" : "vertical"));
  const collapsed = $derived(scope.collapsed && orientation === "vertical");
  // Of the entries of a list that match, the one that names most of the path is current.
  const current = $derived.by(() => {
    if (currentProp !== undefined) return currentProp;
    if (href === undefined || !matchesPath(href, scope.currentPath, match)) return false;
    return pass === undefined || specificity(href) >= pass.roster.best;
  });
  // `page` says that the link is the page being shown. A section the page lies in, and a
  // button, are current and no more.
  const mark = $derived(
    href !== undefined && matchesPath(href, scope.currentPath, "exact") ? "page" : "true",
  );

  // The component's own hold on its element. `ref` is the consumer's.
  let element = $state<HTMLElement | null>(null);
  // The label as text, for the tooltip of an item that shows its icon alone.
  let said = $state("");

  const readLabel: Attachment<HTMLElement> = (node) => {
    const read = (): void => {
      said = node.textContent.trim();
    };
    const observer = new MutationObserver(read);
    observer.observe(node, { childList: true, characterData: true, subtree: true });
    read();
    return () => {
      observer.disconnect();
    };
  };

  // Beside what the consumer listens with: an item that is followed closes the drawer its
  // list stands in.
  const closes: Attachment<HTMLElement> = (node) =>
    on(node, "click", () => {
      if (!disabled) scope.close?.();
    });

  if (!surveyed) {
    $effect(() => {
      if (href === undefined && rest.onclick === undefined) {
        warn("NavItem", "no href and no onclick. An item that goes nowhere does nothing.");
      }
      if (href !== undefined && match === "prefix" && isRoot(href)) {
        warn(
          "NavItem",
          `the href ${JSON.stringify(href)} is the root of the site, which every path goes on ` +
            'from. It is current at the root alone: say match="exact".',
        );
      }
      if (collapsed && icon === undefined) {
        warn(
          "NavItem",
          "no icon. In a collapsed sidebar the first character of its label stands in for one.",
        );
      }
    });
  }
</script>

{#if !surveyed}
  <li
    data-ui="nav-item"
    data-orientation={orientation}
    data-variant={pass?.variant ?? "ghost"}
    data-current={current ? "" : undefined}
    data-collapsed={collapsed ? "" : undefined}
    data-initial={collapsed && icon === undefined ? "" : undefined}
    class={recipe.root(undefined, className)}
  >
    <!-- An anchor has no disabled state. Without href it cannot be followed or focused, and
         the role keeps it a link for assistive technology. -->
    <svelte:element
      this={href === undefined ? "button" : "a"}
      data-ui="nav-item.link"
      {...rest}
      bind:this={
        () => element,
        (node) => {
          element = node;
          ref =
            node instanceof HTMLAnchorElement || node instanceof HTMLButtonElement ? node : null;
        }
      }
      type={href === undefined ? "button" : undefined}
      href={disabled ? undefined : href}
      role={href !== undefined && disabled ? "link" : rest.role}
      disabled={href === undefined && disabled ? true : undefined}
      aria-current={current ? mark : undefined}
      aria-disabled={href !== undefined && disabled ? "true" : rest["aria-disabled"]}
      class={pressable.root(undefined, recipe.part("link", classes?.link))}
      {@attach closes}
      {@attach tooltip(collapsed && !disabled ? said : undefined, {
        placement: "right",
        relation: "none",
      })}
    >
      {#if icon}
        <span data-ui="nav-item.icon" class={recipe.part("icon", classes?.icon)}>
          <Icon {icon} />
        </span>
      {/if}
      {#if orientation === "vertical" && !collapsed}
        <!-- Too long for its list, the label is cut, and the link shows the rest. -->
        <Truncate data-ui="nav-item.label" class={recipe.part("label", classes?.label)}>
          {@render children()}
        </Truncate>
      {:else}
        <span
          data-ui="nav-item.label"
          class={recipe.part("label", classes?.label)}
          {@attach collapsed && readLabel}
        >
          {@render children()}
        </span>
      {/if}
      {#if trailing}
        <span data-ui="nav-item.trailing" class={recipe.part("trailing", classes?.trailing)}>
          {@render trailing()}
        </span>
      {/if}
    </svelte:element>
  </li>
{/if}
