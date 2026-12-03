<script lang="ts">
  import { Button, Field, type LabelPlacement, TextInput, Tile } from "@privaty/ui";

  const placements: LabelPlacement[] = ["top", "start", "end", "floating", "hidden"];

  let volume = $state(40);
  let notes = $state("");
  let comment = $state("");
  let plan = $state("team");
  let rating = $state(0);
  let field = $state<Field>();
</script>

<h1 class="sr-only">Field</h1>

<Tile
  title="Around a control the library does not have"
  description="The snippet's props go on the control: the id, the name, the description and the state. The frame is the one every library control has."
>
  <div class="grid gap-4 sm:grid-cols-2">
    <Field label="Volume" description="Of the notification sound">
      {#snippet children({ props })}
        <input type="range" {...props} bind:value={volume} class="w-full" />
      {/snippet}
    </Field>
    <Field label="Plan" error={plan === "" ? "Choose a plan" : undefined}>
      {#snippet children({ props })}
        <select
          {...props}
          bind:value={plan}
          class="rounded-ui-control border-ui border-ui-line-control px-2 py-1"
        >
          <option value="">None</option>
          <option value="team">Team</option>
          <option value="business">Business</option>
        </select>
      {/snippet}
    </Field>
    <Field label="Rating" description="A control that is not a form element" required>
      {#snippet children({ props, disabled })}
        <div
          {...props}
          role="slider"
          tabindex="0"
          aria-valuemin={0}
          aria-valuemax={5}
          aria-valuenow={rating}
          aria-disabled={disabled}
          class="flex gap-1"
        >
          {#each [1, 2, 3, 4, 5] as star (star)}
            <button
              type="button"
              tabindex="-1"
              aria-label="{star} of 5"
              class={star <= rating ? "text-ui-text" : "text-ui-disabled"}
              onclick={() => (rating = star)}>★</button
            >
          {/each}
        </div>
      {/snippet}
    </Field>
    <TextInput
      label="A TextInput beside them"
      description="The same label, marker and messages"
      required
    />
  </div>
</Tile>

<Tile
  title="In a library box"
  description="variant=&quot;box&quot; draws the control area as the box every box control has. A chromeless control fills it."
>
  <div class="grid gap-4 sm:grid-cols-2">
    <Field label="Notes" variant="box" filled={notes !== ""}>
      {#snippet children({ props })}
        <input
          {...props}
          bind:value={notes}
          class="min-w-0 flex-1 self-stretch bg-transparent outline-none"
        />
      {/snippet}
    </Field>
    <Field label="Notes, floating" variant="box" labelPlacement="floating" required>
      {#snippet children({ props })}
        <input
          {...props}
          bind:value={notes}
          placeholder="Write something"
          class="min-w-0 flex-1 self-stretch bg-transparent outline-none placeholder:text-ui-subtle"
        />
      {/snippet}
    </Field>
    <Field
      label="Comment, floating"
      variant="box"
      labelPlacement="floating"
      filled={comment !== ""}
      description="Not an input, so it says when it is filled"
    >
      {#snippet children({ props, floated })}
        <div
          {...props}
          role="textbox"
          tabindex="0"
          contenteditable="plaintext-only"
          bind:textContent={comment}
          data-placeholder={floated ? "Write a comment" : undefined}
          class="min-w-0 flex-1 outline-none empty:before:text-ui-subtle empty:before:content-[attr(data-placeholder)]"
        ></div>
      {/snippet}
    </Field>
    <Field label="Invalid" variant="box" error="Something is wrong with it" filled>
      {#snippet children({ props })}
        <input
          {...props}
          value="A value"
          class="min-w-0 flex-1 self-stretch bg-transparent outline-none"
        />
      {/snippet}
    </Field>
    <Field label="Disabled" variant="box" disabled filled>
      {#snippet children({ props })}
        <input
          {...props}
          value="A value"
          class="min-w-0 flex-1 self-stretch bg-transparent outline-none"
        />
      {/snippet}
    </Field>
  </div>
</Tile>

<Tile
  title="Label placement"
  description="Floating needs a box to sit in. With the plain variant it renders as top."
>
  <div class="grid gap-6 sm:grid-cols-2">
    <div class="grid content-start gap-4 [--ui-field-label-width:6rem]">
      {#each placements as labelPlacement (labelPlacement)}
        <Field label="Volume" {labelPlacement} description="plain, {labelPlacement}">
          {#snippet children({ props })}
            <input type="range" {...props} class="w-full" />
          {/snippet}
        </Field>
      {/each}
    </div>
    <div class="grid content-start gap-4 [--ui-field-label-width:6rem]">
      {#each placements as labelPlacement (labelPlacement)}
        <Field label="Notes" variant="box" {labelPlacement} description="box, {labelPlacement}">
          {#snippet children({ props })}
            <input {...props} class="min-w-0 flex-1 self-stretch bg-transparent outline-none" />
          {/snippet}
        </Field>
      {/each}
    </div>
  </div>
</Tile>

<Tile title="focus()" description="Focuses the element that received the props, whatever it is.">
  <div class="grid gap-3">
    <Field bind:this={field} label="Volume">
      {#snippet children({ props })}
        <input type="range" {...props} class="w-full" />
      {/snippet}
    </Field>
    <div><Button onclick={() => field?.focus()}>Focus the control</Button></div>
  </div>
</Tile>
