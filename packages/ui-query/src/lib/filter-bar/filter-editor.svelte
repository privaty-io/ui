<!-- Internal. The editor of one condition: the field, the operator, the value and two actions.
     It is rendered while its popover is open, and its draft lives as long as it does. -->
<script lang="ts">
  import {
    Button,
    commitsWithEnter,
    focusQuietly,
    Select,
    setFieldContext,
    watchModality,
  } from "@privaty/ui";
  import type { Attachment } from "svelte/attachments";
  import { on } from "svelte/events";
  import { typedInto } from "./controls.js";
  import { Draft } from "./draft.svelte.js";
  import FilterValue from "./filter-value.svelte";
  import { fieldText, operatorText } from "./text.js";
  import type { BarTools } from "./tools.js";

  interface Props {
    tools: BarTools;
    /** The place of the chip that is edited. `null`: a new condition. */
    index: number | null;
    /** The id the value control is given. */
    valueId: string;
    close: () => void;
  }

  const { tools, index, valueId, close }: Props = $props();

  // Every control here is required, and a marker on each says nothing: a missing value is
  // said as the condition is applied.
  setFieldContext(() => ({ labelPlacement: tools.placement, marker: "none" }));

  const draft = new Draft({
    queryState: () => tools.queryState,
    index: () => index,
    fields: () => tools.fields,
    labels: () => tools.labels,
    locale: () => tools.wording.locale,
  });

  // A condition on a field the bar does not offer is still one that can be changed.
  const fields = $derived(
    draft.field === "" || tools.fields.includes(draft.field)
      ? tools.fields
      : [...tools.fields, draft.field],
  );
  const fieldOptions = $derived(
    fields.map((name) => ({ value: name, label: fieldText(tools.wording, name) })),
  );
  const operatorOptions = $derived(
    (draft.facts?.operators ?? []).map(({ name }) => ({
      value: name,
      label: operatorText(tools.labels, draft.facts, name),
    })),
  );
  // Inside its box the label is all that says what the box is: it is the field's name there.
  const valueLabel = $derived(
    tools.placement === "floating" ? fieldText(tools.wording, draft.field) : tools.labels.value,
  );

  // What is told of a value that was refused has the focus, after a key with a ring.
  $effect(() => {
    watchModality();
  });

  function apply(): void {
    if (draft.apply()) {
      close();
      return;
    }
    const control = document.querySelector<HTMLElement>(`[id="${CSS.escape(valueId)}"]`);
    if (control) focusQuietly(control);
  }

  // On the box around the value control: the control's own handler has run by then, so what
  // was typed is in the draft. The key is kept from a form the bar may stand in.
  const applyOnEnter: Attachment<HTMLElement> = (node) =>
    on(node, "keydown", (event) => {
      if (!commitsWithEnter(event) || !typedInto(draft.control, event)) return;
      event.preventDefault();
      apply();
    });
</script>

<div data-ui="filter-bar.editor" class={tools.part("editor")}>
  <div data-ui="filter-bar.editor-field" class={tools.part("editorField")}>
    <Select
      label={tools.labels.field}
      options={fieldOptions}
      clearable={false}
      value={draft.field}
      onvaluechange={(field) => {
        if (field !== null) draft.setField(field);
      }}
    />
  </div>
  <div data-ui="filter-bar.editor-operator" class={tools.part("editorOperator")}>
    <Select
      label={tools.labels.operator}
      options={operatorOptions}
      clearable={false}
      value={draft.operator}
      onvaluechange={(operator) => {
        if (operator !== null) draft.setOperator(operator);
      }}
    />
  </div>
  {#if draft.control !== "none"}
    <div data-ui="filter-bar.editor-value" class={tools.part("editorValue")} {@attach applyOnEnter}>
      <FilterValue {draft} id={valueId} label={valueLabel} wording={tools.wording} />
    </div>
  {/if}
  <div data-ui="filter-bar.editor-footer" class={tools.part("editorFooter")}>
    <Button size={tools.size} onclick={close}>{tools.labels.cancel}</Button>
    <Button variant="primary" size={tools.size} onclick={apply}>{tools.labels.apply}</Button>
  </div>
</div>
