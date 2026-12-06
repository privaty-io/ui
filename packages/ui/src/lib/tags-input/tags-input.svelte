<script lang="ts">
  import { untrack } from "svelte";
  import type { Attachment } from "svelte/attachments";
  import { on } from "svelte/events";
  import { getUiConfig } from "../config/context.svelte.js";
  import { useDefaults } from "../config/use-defaults.js";
  import ControlButton from "../field/control-button.svelte";
  import FieldFrame from "../field/field-frame.svelte";
  import { FieldState } from "../field/field-state.svelte.js";
  import Icon from "../icon/icon.svelte";
  import { useRecipe } from "../recipes/use-recipe.js";
  import { tagsInControl } from "../tag/in-control.js";
  import Tag from "../tag/tag.svelte";
  import { controlRecipe, fieldRecipe, tagsInputRecipe } from "../theme/recipes.js";
  import { trimmed } from "./pieces.js";
  import { TagsEntry } from "./tags-entry.svelte.js";
  import type { TagsInputAction, TagsInputProps } from "./types.js";

  let {
    value = $bindable(),
    defaultValue,
    name,
    form,
    placeholder,
    icon,
    leading,
    trailing,
    separators,
    normalize,
    allowDuplicates = false,
    maxTags,
    clearable: clearableProp,
    tag,
    onvaluechange,
    onvaluecommit,
    onreject,
    label,
    labelPlacement,
    description,
    error,
    invalid,
    required,
    disabled,
    readonly,
    size,
    id,
    class: className,
    classes,
    ref = $bindable(),
    oninput,
    onbeforeinput,
    onkeydown,
    onpaste,
    ...rest
  }: TagsInputProps = $props();

  const uid = $props.id();
  const config = getUiConfig();
  const labels = $derived(config.labels.tagsInput);
  const defaults = useDefaults("TagsInput", ["labelPlacement", "size", "clearable", "separators"]);
  const recipe = useRecipe(fieldRecipe, tagsInputRecipe);
  const box = useRecipe(controlRecipe);
  let input = $state<HTMLInputElement | null>(null);
  // The keyboard is the control's: a tag is reached with the arrow keys, and is no tab stop.
  tagsInControl();

  const tags = $derived<readonly string[]>(value ?? []);
  const mounted = untrack(() => [...tags]);
  const valuesId = $derived(`${id ?? uid}-values`);

  // svelte-ignore state_referenced_locally (the id it starts with is where the server put it)
  const entry: TagsEntry = new TagsEntry({
    uid,
    id,
    value: () => tags,
    write: (next: string[], action: TagsInputAction, changed: string[]) => {
      value = next;
      onvaluechange?.(next, { action, tags: changed });
      onvaluecommit?.(next, { action, tags: changed });
    },
    reset: () => {
      value = [...(defaultValue ?? mounted)];
    },
    usable: () => usable,
    separators: () => separators ?? defaults()?.separators ?? [","],
    rules: () => ({ normalize: normalize ?? trimmed, allowDuplicates, maxTags }),
    onreject: () => onreject,
    labels: () => labels,
    input: () => input,
    root: () => field.root,
  });

  // What the control says of a value it did not take, when the consumer says nothing.
  const refused = $derived.by(() => {
    const reason = entry.refusal?.reason;
    if (reason === "limit") return labels.rejectedLimit(maxTags ?? tags.length);
    if (reason === "duplicate") return labels.rejectedDuplicate;
    return reason === "invalid" ? labels.rejectedInvalid : undefined;
  });
  const given = $derived(
    typeof error === "string" ? error !== "" : (error?.some((text) => text !== "") ?? false),
  );

  const fieldInput = $derived({
    label,
    labelPlacement,
    description,
    // The consumer's word wins. The control's own is a message, and marks nothing invalid.
    error: given ? error : refused,
    invalid: invalid ?? given,
    required,
    disabled,
    readonly,
    size,
    id,
    "aria-label": rest["aria-label"],
    "aria-labelledby": rest["aria-labelledby"],
    "aria-describedby": rest["aria-describedby"],
    defaults: defaults(),
    filled: tags.length > 0 || entry.draft !== "",
    placeholder: tags.length === 0 ? placeholder : undefined,
    // A resting label would lie over that content.
    alwaysFloated: leading !== undefined || trailing !== undefined,
    // Focusing the field reads the values it already holds.
    describedBy: tags.length > 0 ? valuesId : undefined,
  });
  const field: FieldState = new FieldState({
    component: "TagsInput",
    uid,
    kind: () => "box",
    labelable: true,
    text: true,
    input: () => fieldInput,
  });
  const usable = $derived(!field.disabled && !field.readonly);
  const clearable = $derived(clearableProp ?? defaults()?.clearable ?? true);

  const tagKeys: Attachment<HTMLElement> = (list) => on(list, "keydown", entry.tagKey);

  /** Moves focus to the input. */
  export function focus(): void {
    input?.focus();
  }
</script>

{#snippet control()}
  {#if leading || icon}
    <span
      data-ui="tags-input.leading"
      data-icon={leading ? undefined : ""}
      class={box.part("leading", recipe.part("leading", classes?.leading))}
    >
      {#if leading}{@render leading()}{:else if icon}<Icon {icon} />{/if}
    </span>
  {/if}
  <div data-ui="tags-input.content" class={recipe.part("content", classes?.content)}>
    {#if tags.length > 0}
      <!-- svelte-ignore a11y_no_redundant_roles (a list without markers, and one that is no
           box of its own, is no list to Safari unless it says so) -->
      <ul
        role="list"
        data-ui="tags-input.tags"
        aria-label={labels.tags}
        class={recipe.part("tags", classes?.tags)}
        {@attach tagKeys}
      >
        {#each tags as text, index (index)}
          <li>
            <Tag
              size={field.size}
              onremove={field.tools
                ? () => {
                    entry.remove(index);
                  }
                : undefined}
            >
              {#if tag}{@render tag({ tag: text })}{:else}{text}{/if}
            </Tag>
          </li>
        {/each}
      </ul>
      <!-- What the field holds, for whoever comes to it without seeing the tags. -->
      <span id={valuesId} class="sr-only">{tags.join(", ")}</span>
    {/if}
    <input
      data-ui="tags-input.input"
      type="text"
      enterkeyhint="done"
      autocomplete="off"
      {form}
      {...rest}
      bind:this={
        () => input,
        (node) => {
          input = node;
          ref = node;
        }
      }
      {...field.controlProps}
      value={entry.draft}
      class={box.part("input", recipe.part("input", classes?.input))}
      oninput={(event) => {
        oninput?.(event);
        entry.edited(event.currentTarget.value);
      }}
      onbeforeinput={(event) => {
        onbeforeinput?.(event);
        entry.guard(event);
      }}
      onkeydown={(event) => {
        onkeydown?.(event);
        entry.key(event);
      }}
      onpaste={(event) => {
        onpaste?.(event);
        entry.pasted(event);
      }}
    />
  </div>
  {#if trailing}
    <span
      data-ui="tags-input.trailing"
      class={box.part("trailing", recipe.part("trailing", classes?.trailing))}
    >
      {@render trailing()}
    </span>
  {/if}
  {#if clearable && tags.length > 0 && field.tools}
    <!-- Not a tab stop: with a keyboard, Backspace takes one away after the other. -->
    <ControlButton
      name="tags-input.clear"
      icon="close"
      tabindex={-1}
      aria-label={labels.clear}
      class={recipe.part("clear", classes?.clear)}
      onclick={entry.clear}
    />
  {/if}
{/snippet}

<FieldFrame
  name="tags-input"
  {field}
  {recipe}
  class={className}
  {classes}
  attributes={{ "data-icon": icon && !leading ? "" : undefined }}
  {control}
  submit={{ name, value: tags, form }}
/>
