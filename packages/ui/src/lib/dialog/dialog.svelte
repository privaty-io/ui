<script lang="ts">
  import { getUiConfig } from "../config/context.svelte.js";
  import { useDefaults } from "../config/use-defaults.js";
  import ModalFrame from "../layers/modal-frame.svelte";
  import { Overlay } from "../layers/overlay.svelte.js";
  import { useRecipe } from "../recipes/use-recipe.js";
  import { backdropRecipe, dialogRecipe } from "../theme/recipes.js";
  import type { DialogProps } from "./types.js";

  let {
    open: openProp = $bindable(),
    title,
    description,
    size: sizeProp,
    closeButton: closeButtonProp,
    closeOnEscape: closeOnEscapeProp,
    closeOnOutsidePress: closeOnOutsidePressProp,
    initialFocus,
    returnFocus,
    keepMounted,
    trigger,
    children,
    footer,
    onopenchange,
    class: className,
    classes,
    ref = $bindable(),
    ...rest
  }: DialogProps = $props();
  const open = $derived(openProp ?? false);

  const uid = $props.id();
  const config = getUiConfig();
  const defaults = useDefaults("Dialog", [
    "size",
    "closeButton",
    "closeOnEscape",
    "closeOnOutsidePress",
    "keepMounted",
  ]);
  const recipe = useRecipe(dialogRecipe);
  const veil = useRecipe(backdropRecipe);

  const id = $derived(rest.id ?? uid);
  const size = $derived(sizeProp ?? defaults()?.size ?? "md");
  const closeButton = $derived(closeButtonProp ?? defaults()?.closeButton ?? true);
  const closeOnEscape = $derived(closeOnEscapeProp ?? defaults()?.closeOnEscape ?? true);
  const closeOnOutsidePress = $derived(
    closeOnOutsidePressProp ?? defaults()?.closeOnOutsidePress ?? true,
  );

  const overlay = new Overlay({
    kind: "modal",
    id: () => id,
    popup: "dialog",
    open: () => open,
    write: (next) => {
      openProp = next;
    },
    onopenchange: () => onopenchange,
    closeOnEscape: () => closeOnEscape,
    closeOnOutsidePress: () => closeOnOutsidePress,
    initialFocus: () => initialFocus,
    returnFocus: () => returnFocus ?? true,
    keepMounted: () => keepMounted ?? defaults()?.keepMounted ?? false,
  });
</script>

{#snippet body()}{@render children({ close: overlay.close })}{/snippet}
{#snippet actions()}{@render footer?.({ close: overlay.close })}{/snippet}

{#if trigger}{@render trigger({ props: overlay.triggerProps, open })}{/if}
<ModalFrame
  {overlay}
  component="Dialog"
  name="dialog"
  {id}
  {title}
  {description}
  closeLabel={closeButton ? config.labels.dialog.close : undefined}
  trapped={!closeButton && !closeOnEscape && !closeOnOutsidePress}
  scrollsWhole
  attributes={rest}
  marks={{ "data-size": size }}
  class={recipe.root({ size }, className)}
  backdropClass={veil.root(undefined, recipe.part("backdrop", classes?.backdrop))}
  part={(name) => recipe.part(name, classes?.[name])}
  {body}
  footer={footer ? actions : undefined}
  bind:ref
/>
