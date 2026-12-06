<script lang="ts">
  import { DEV } from "esm-env";
  import Button from "../button/button.svelte";
  import { getUiConfig } from "../config/context.svelte.js";
  import { useDefaults } from "../config/use-defaults.js";
  import ModalFrame from "../layers/modal-frame.svelte";
  import { Overlay } from "../layers/overlay.svelte.js";
  import { useRecipe } from "../recipes/use-recipe.js";
  import TextInput from "../text-input/text-input.svelte";
  import { backdropRecipe, confirmDialogRecipe, dialogRecipe } from "../theme/recipes.js";
  import type { ConfirmDialogChangeDetail, ConfirmDialogProps } from "./types.js";

  let {
    open: openProp = $bindable(),
    title,
    description,
    confirmLabel,
    cancelLabel,
    tone: toneProp,
    confirmPhrase,
    loading = false,
    size: sizeProp,
    closeOnEscape,
    closeOnOutsidePress,
    returnFocus,
    trigger,
    children,
    onconfirm,
    oncancel,
    onopenchange,
    class: className,
    classes,
    ref = $bindable(),
    ...rest
  }: ConfirmDialogProps = $props();
  const open = $derived(openProp ?? false);

  const uid = $props.id();
  const config = getUiConfig();
  const defaults = useDefaults("ConfirmDialog", [
    "tone",
    "size",
    "closeOnEscape",
    "closeOnOutsidePress",
  ]);
  const recipe = useRecipe(dialogRecipe, confirmDialogRecipe);
  const veil = useRecipe(backdropRecipe);

  const id = $derived(rest.id ?? uid);
  const tone = $derived(toneProp ?? defaults()?.tone ?? "neutral");
  const size = $derived(sizeProp ?? defaults()?.size ?? "sm");
  const phrase = $derived(confirmPhrase === "" ? undefined : confirmPhrase);

  let typed = $state("");
  let pending = $state(false);
  const busy = $derived(loading || pending);
  // As typed, without the whitespace around it, and however an accented letter was entered.
  const matched = $derived(phrase === undefined || typed.trim().normalize() === phrase.normalize());

  const overlay: Overlay = new Overlay({
    kind: "modal",
    id: () => id,
    popup: "dialog",
    open: () => open,
    write: (next) => {
      openProp = next;
    },
    onopenchange: () => changed,
    // Nothing dismisses it while it is confirming.
    closeOnEscape: () => !busy && (closeOnEscape ?? defaults()?.closeOnEscape ?? true),
    closeOnOutsidePress: () =>
      !busy && (closeOnOutsidePress ?? defaults()?.closeOnOutsidePress ?? false),
    // The least destructive place: a stray Enter there changes nothing.
    initialFocus: () => () =>
      overlay.surface?.querySelector<HTMLElement>(
        phrase === undefined ? '[data-ui="confirm-dialog.cancel"]' : "input",
      ) ?? null,
    returnFocus: () => returnFocus ?? true,
  });

  function changed(next: boolean, detail: ConfirmDialogChangeDetail): void {
    if (!next && detail.reason !== "select") oncancel?.();
    onopenchange?.(next, detail);
  }

  function cancel(): void {
    if (!busy) overlay.close();
  }

  async function confirm(): Promise<void> {
    if (busy || !matched) return;
    const result: unknown = onconfirm?.();
    if (result instanceof Promise) {
      pending = true;
      try {
        if ((await result) === false) return;
      } finally {
        pending = false;
      }
    } else if (result === false) {
      return;
    }
    overlay.request(false, "select");
  }

  // Empty each time it opens.
  $effect(() => {
    if (!open) typed = "";
  });

  if (DEV) {
    $effect(() => {
      if (open && tone === "critical" && description === undefined) {
        console.warn(
          "[@privaty/ui] ConfirmDialog: critical without a description. Say what will " +
            "happen, and whether it can be undone.",
        );
      }
    });
  }
</script>

{#snippet body()}
  {@render children?.()}
  {#if phrase !== undefined}
    <div data-ui="confirm-dialog.phrase" class={recipe.part("phrase", classes?.phrase)}>
      <span
        data-ui="confirm-dialog.phrase-text"
        class={recipe.part("phraseText", classes?.phraseText)}>{phrase}</span
      >
      <TextInput
        label={config.labels.confirmDialog.phrase(phrase)}
        value={typed}
        oninput={(event) => {
          typed = event.currentTarget.value;
        }}
        readonly={busy ? "busy" : undefined}
        autocomplete="off"
        autocapitalize="off"
        autocorrect="off"
        spellcheck={false}
        class={recipe.part("phraseField", classes?.phraseField)}
        onkeydown={(event) => {
          if (event.key !== "Enter") return;
          event.preventDefault();
          void confirm();
        }}
      />
    </div>
  {/if}
{/snippet}

{#snippet actions()}
  <Button
    data-ui="confirm-dialog.cancel"
    aria-disabled={busy ? "true" : undefined}
    class={recipe.part("cancel", classes?.cancel)}
    onclick={cancel}
  >
    {cancelLabel ?? config.labels.confirmDialog.cancel}
  </Button>
  <Button
    data-ui="confirm-dialog.confirm"
    variant="primary"
    tone={tone === "critical" ? "critical" : undefined}
    loading={busy}
    aria-disabled={matched ? undefined : "true"}
    class={recipe.part("confirm", classes?.confirm)}
    onclick={() => {
      void confirm();
    }}
  >
    {confirmLabel ?? config.labels.confirmDialog.confirm}
  </Button>
{/snippet}

{#if trigger}{@render trigger({ props: overlay.triggerProps, open })}{/if}
<ModalFrame
  {overlay}
  component="ConfirmDialog"
  name="confirm-dialog"
  partsName="dialog"
  scrollsWhole
  {id}
  {title}
  {description}
  attributes={{ role: "alertdialog", ...rest }}
  marks={{ "data-size": size, "data-tone": tone, "data-loading": busy ? "" : undefined }}
  class={recipe.root({ size, tone }, className)}
  backdropClass={veil.root(undefined, recipe.part("backdrop", classes?.backdrop))}
  part={(name) => recipe.part(name, name === "close" ? undefined : classes?.[name])}
  body={children || phrase !== undefined ? body : undefined}
  footer={actions}
  bind:ref
/>
