<script lang="ts">
  import { DEV } from "esm-env";
  import { createAttachmentKey } from "svelte/attachments";
  import type { TriggerProps } from "../layers/types.js";
  import TooltipHint from "./tooltip-hint.svelte";
  import type { TooltipProps } from "./types.js";

  let {
    open = $bindable(),
    relation = "description",
    disabled = false,
    trigger,
    children,
    ref = $bindable(),
    ...rest
  }: TooltipProps = $props();

  const uid = $props.id();
  const key = createAttachmentKey();
  let target = $state.raw<HTMLElement | null>(null);

  const keep = (node: HTMLElement): (() => void) => {
    target = node;
    return () => {
      if (target === node) target = null;
    };
  };

  // What the tooltip says is there for assistive technology whether the bubble is or not: the
  // trigger points at a copy of the content that is always in the page.
  const linked = $derived(!disabled && relation !== "none");
  const triggerProps = $derived<TriggerProps>({
    "aria-describedby": linked && relation === "description" ? uid : undefined,
    "aria-labelledby": linked && relation === "label" ? uid : undefined,
    [key]: keep,
  });

  if (DEV) {
    $effect(() => {
      if (!target) {
        console.warn(
          "[@privaty/ui] Tooltip: its trigger got no props. Spread the snippet's props onto " +
            "the element the tooltip is for.",
        );
      } else if (relation === "label" && !disabled && target.textContent.trim() !== "") {
        console.warn(
          '[@privaty/ui] Tooltip: relation="label" on a trigger that has text of its own. ' +
            "The tooltip replaces that text as its name.",
        );
      }
    });
  }
</script>

{@render trigger({ props: triggerProps, open: open ?? false })}
{#if linked}<span id={uid} hidden>{@render children()}</span>{/if}
<TooltipHint {target} content={children} {disabled} {...rest} bind:open bind:ref />
