<script lang="ts">
  import { getUiConfig } from "../config/context.svelte.js";
  import { useDefaults } from "../config/use-defaults.js";
  import ModalFrame from "../layers/modal-frame.svelte";
  import { Overlay } from "../layers/overlay.svelte.js";
  import { useRecipe } from "../recipes/use-recipe.js";
  import { backdropRecipe, sheetRecipe } from "../theme/recipes.js";
  import SheetHandle from "./sheet-handle.svelte";
  import type { SheetProps } from "./types.js";

  let {
    open: openProp = $bindable(),
    title,
    description,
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
  }: SheetProps = $props();
  const open = $derived(openProp ?? false);

  const uid = $props.id();
  const config = getUiConfig();
  const defaults = useDefaults("Sheet", ["closeOnEscape", "closeOnOutsidePress", "keepMounted"]);
  const recipe = useRecipe(sheetRecipe);
  const veil = useRecipe(backdropRecipe);

  const id = $derived(rest.id ?? uid);

  const overlay = new Overlay({
    kind: "modal",
    id: () => id,
    popup: "dialog",
    open: () => open,
    write: (next) => {
      openProp = next;
    },
    onopenchange: () => onopenchange,
    closeOnEscape: () => closeOnEscapeProp ?? defaults()?.closeOnEscape ?? true,
    closeOnOutsidePress: () => closeOnOutsidePressProp ?? defaults()?.closeOnOutsidePress ?? true,
    initialFocus: () => initialFocus,
    focusText: () => false,
    returnFocus: () => returnFocus ?? true,
    keepMounted: () => keepMounted ?? defaults()?.keepMounted ?? false,
  });
</script>

{#snippet handle()}
  <SheetHandle class={recipe.part("handle", classes?.handle)} onclose={overlay.close} />
{/snippet}
{#snippet body()}{@render children({ close: overlay.close })}{/snippet}
{#snippet actions()}{@render footer?.({ close: overlay.close })}{/snippet}

{#if trigger}{@render trigger({ props: overlay.triggerProps, open })}{/if}
<ModalFrame
  {overlay}
  component="Sheet"
  name="sheet"
  {id}
  {title}
  {description}
  closeLabel={config.labels.sheet.close}
  attributes={rest}
  class={recipe.root(undefined, className)}
  backdropClass={veil.root(undefined, recipe.part("backdrop", classes?.backdrop))}
  part={(name) => recipe.part(name, classes?.[name])}
  lead={handle}
  grip
  swipe="bottom"
  {body}
  footer={footer ? actions : undefined}
  bind:ref
/>
