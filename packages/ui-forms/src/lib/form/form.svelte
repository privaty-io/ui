<script lang="ts" generics="Values, Result">
  import { getUiConfig, setFieldContext } from "@privaty/ui";
  import { useDefaults, useRecipe } from "@privaty/ui/recipes";
  import type { Attachment } from "svelte/attachments";
  import { on } from "svelte/events";
  import { formSettings } from "../config.js";
  import { coreOf } from "../controller/internals.js";
  import { formAttributes } from "../controller/mounting.js";
  import { formRecipe } from "../theme/recipes.js";
  import { setForm } from "./context.js";
  import { minorityMarker } from "./markers.svelte.js";
  import type { FormProps } from "./types.js";

  let {
    form,
    marker: markerProp,
    validationDebounce,
    resetOnSuccess,
    focusOnError,
    onsuccess,
    onfailure,
    onsubmit,
    children,
    class: className,
    ref = $bindable(),
    ...rest
  }: FormProps<Values, Result> = $props();

  const defaults = useDefaults("Form", [
    "marker",
    "validationDebounce",
    "resetOnSuccess",
    "focusOnError",
  ]);
  const recipe = useRecipe(formRecipe);
  const settings = formSettings(getUiConfig());
  // The component's own hold on its element. `ref` is the consumer's.
  let element = $state<HTMLFormElement | null>(null);

  // The controller is read once: a form is one controller's for as long as it is in the page.
  // svelte-ignore state_referenced_locally
  const attributes = formAttributes(coreOf(form), () => ({
    settings,
    validationDebounce: validationDebounce ?? defaults()?.validationDebounce ?? 400,
    resetOnSuccess: resetOnSuccess ?? defaults()?.resetOnSuccess ?? true,
    focusOnError: focusOnError ?? defaults()?.focusOnError ?? true,
    onsuccess: (result) => onsuccess?.(result),
    onfailure: (error) => onfailure?.(error),
  }));
  // svelte-ignore state_referenced_locally
  setForm(form);

  const marker = $derived(markerProp ?? defaults()?.marker);
  const counted = minorityMarker(
    () => element,
    () => marker === "auto",
  );
  // The policy and nothing else: what is disabled, read-only or small is not the form's to say.
  setFieldContext(() => ({ marker: marker === "auto" ? counted() : marker }));

  // The backend's own `onsubmit` is among the attributes, and would take the place of the
  // page's: that one listens beside it. An attempt the controller ignores reaches neither.
  const heard: Attachment<HTMLFormElement> = (node) =>
    on(node, "submit", (event) => {
      onsubmit?.(event);
    });
</script>

<form
  data-ui="form"
  {...rest}
  {...attributes}
  action={attributes.action}
  enctype={attributes.enctype}
  bind:this={
    () => element,
    (node) => {
      element = node;
      ref = node;
    }
  }
  data-submitting={form.submitting ? "" : undefined}
  data-dirty={form.dirty ? "" : undefined}
  data-ready={form.ready ? "" : undefined}
  class={recipe.root(undefined, className)}
  {@attach heard}
>
  {@render children()}
</form>
