<!-- @component
What is inside every kind of button: leading icon, label, trailing icon, and the spinner that
takes the leading icon's place or lies over the label. The part names come from the component that
renders it, so a link's parts are `link.icon` and not `button.icon`.
-->
<script lang="ts">
  import type { Snippet } from "svelte";
  import Icon from "../icon/icon.svelte";
  import Spinner from "../spinner/spinner.svelte";
  import type { IconSource } from "../types.js";

  type Part = "icon" | "label" | "trailingIcon" | "spinner";

  interface Props {
    /** The component's `data-ui` name. */
    name: string;
    /** The classes of a part: the recipe's with the instance's. */
    part: (part: Part) => string;
    icon?: IconSource;
    trailingIcon?: IconSource;
    spinner?: boolean;
    children?: Snippet;
    /** Rendered last, after the trailing icon. */
    after?: Snippet;
  }

  const { name, part, icon, trailingIcon, spinner = false, children, after }: Props = $props();

  // With no leading icon to replace, the spinner lies over the label and the width stays as it is.
  const centered = $derived(icon === undefined && children !== undefined);
</script>

<!-- No whitespace between the parts: in the inline text variant it would be drawn, underlined. -->
{#if spinner}<span
    data-ui="{name}.spinner"
    data-centered={centered ? "" : undefined}
    class={part("spinner")}><Spinner aria-hidden="true" /></span
  >{:else if icon}<span data-ui="{name}.icon" class={part("icon")}><Icon {icon} /></span
  >{/if}{#if children}<span data-ui="{name}.label" class={part("label")}>{@render children()}</span
  >{/if}{#if trailingIcon}<span data-ui="{name}.trailing-icon" class={part("trailingIcon")}
    ><Icon icon={trailingIcon} /></span
  >{/if}{@render after?.()}
