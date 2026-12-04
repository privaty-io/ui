<script lang="ts">
  import { isCoarse } from "../presentation/viewport.svelte.js";
  import { getUiConfig } from "../config/context.svelte.js";
  import { useDefaults } from "../config/use-defaults.js";
  import ModalFrame from "../layers/modal-frame.svelte";
  import { Overlay } from "../layers/overlay.svelte.js";
  import { useRecipe } from "../recipes/use-recipe.js";
  import { backdropRecipe, drawerRecipe } from "../theme/recipes.js";
  import type { DrawerProps } from "./types.js";

  let {
    open: openProp = $bindable(),
    title,
    description,
    side: sideProp,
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
  }: DrawerProps = $props();
  const open = $derived(openProp ?? false);

  const uid = $props.id();
  const config = getUiConfig();
  const defaults = useDefaults("Drawer", [
    "side",
    "size",
    "closeButton",
    "closeOnEscape",
    "closeOnOutsidePress",
    "keepMounted",
  ]);
  const recipe = useRecipe(drawerRecipe);
  const veil = useRecipe(backdropRecipe);

  const id = $derived(rest.id ?? uid);
  const side = $derived(sideProp ?? defaults()?.side ?? "right");
  const size = $derived(sizeProp ?? defaults()?.size ?? "md");
  const closeButton = $derived(closeButtonProp ?? defaults()?.closeButton ?? true);
  const closeOnEscape = $derived(closeOnEscapeProp ?? defaults()?.closeOnEscape ?? true);
  const closeOnOutsidePress = $derived(
    closeOnOutsidePressProp ?? defaults()?.closeOnOutsidePress ?? true,
  );

  const overlay = new Overlay({
    // A finger did not ask for a keyboard: see `focusInto`.
    focusText: () => !isCoarse(),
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
  component="Drawer"
  name="drawer"
  {id}
  {title}
  {description}
  closeLabel={closeButton ? config.labels.drawer.close : undefined}
  trapped={!closeButton && !closeOnEscape && !closeOnOutsidePress}
  attributes={rest}
  marks={{ "data-side": side, "data-size": size }}
  class={recipe.root({ side, size }, className)}
  backdropClass={veil.root(undefined, recipe.part("backdrop", classes?.backdrop))}
  part={(name) => recipe.part(name, classes?.[name])}
  swipe={side}
  {body}
  footer={footer ? actions : undefined}
  bind:ref
/>
