<!-- Internal. What the actions cell of an editor holds: the session's form, with its three
     actions and what the page puts into it. The controls in the other cells belong to the
     form by its id. One is created for a session, and reads it once. -->
<script lang="ts" generics="Row">
  import { getUiConfig, IconButton } from "@privaty/ui";
  import { Form, HiddenInput } from "@privaty/ui-forms";
  import { useDefaults } from "@privaty/ui/recipes";
  import { untrack } from "svelte";
  import { tableIcons, tableLabels } from "../config.js";
  import { takeFocus } from "../table/focus.svelte.js";
  import type { RowTools } from "../table/tools.js";
  import type { EditorSession } from "./editor.svelte.js";
  import { enter } from "./enter.js";

  interface Props {
    tools: RowTools<Row>;
    session: EditorSession<Row>;
    /** The row that is edited, as it is now. */
    row: Row | undefined;
  }

  const { tools, session, row }: Props = $props();

  const config = getUiConfig();
  const submit = useDefaults("SubmitButton", ["enabledWhen"]);
  const labels = $derived(tableLabels(config));
  const icons = $derived(tableIcons(config));
  // svelte-ignore state_referenced_locally
  const { form, mode, plan, fresh } = session;

  // The gate of the forms package's submit button, on a button of core's.
  const enabledWhen = $derived(tools.saveEnabledWhen ?? submit()?.enabledWhen ?? "dirty-and-valid");
  const open = $derived.by(() => {
    if (!form.ready) return false;
    if (enabledWhen === "always") return true;
    return form.valid && (enabledWhen === "valid" || form.dirty);
  });

  let element = $state<HTMLFormElement | null>(null);

  // An editor that was opened by hand starts in its first control.
  $effect(() => {
    const node = element;
    if (fresh && node) untrack(() => enter(node));
  });
</script>

<div>
  <!-- Its buttons are laid out by the cell, as the actions of any row are. -->
  <Form
    {form}
    bind:ref={element}
    resetOnSuccess={false}
    class="contents"
    onsubmit={(event) => {
      takeFocus(event.submitter);
    }}
    onsuccess={() => {
      tools.editor.saved(session);
    }}
  >
    <IconButton
      type="submit"
      icon={config.icons.check}
      label={mode === "create" ? labels.add : labels.save}
      data-action="save"
      disabled={!open}
      loading={form.submitting}
    />
    <IconButton
      type="reset"
      icon={icons.reset}
      label={labels.reset}
      data-action="reset"
      disabled={!form.dirty || form.submitting}
    />
    <IconButton
      icon={config.icons.close}
      label={labels.cancel}
      data-action="cancel"
      disabled={form.submitting}
      onclick={(event) => {
        takeFocus(event.currentTarget);
        tools.editor.cancel();
      }}
    />
    <!-- The keys of grouped entries are the table's own values: no control holds them, and a
         form that sends what is in its element would leave them out. -->
    {#each plan.keys as key (key.name)}
      <HiddenInput name={key.name} value={key.value} />
    {/each}
    {@render tools.formContent?.({ form, row, mode })}
  </Form>
</div>
