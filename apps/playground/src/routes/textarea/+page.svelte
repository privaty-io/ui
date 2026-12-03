<script lang="ts">
  import { Button, type LabelPlacement, type Size, Textarea, TextInput, Tile } from "@privaty/ui";

  const placements: LabelPlacement[] = ["top", "start", "end", "floating", "hidden"];
  const sizes: Size[] = ["sm", "md", "lg"];
  const long = Array.from({ length: 14 }, (_, index) => `Line ${index + 1}`).join("\n");

  let description = $state("");
  let message = $state("A message that is\nalready two lines long");
  let events = $state<string[]>([]);
  let submitted = $state("");

  function log(line: string): void {
    events = [line, ...events].slice(0, 6);
  }

  function submit(event: SubmitEvent & { currentTarget: HTMLFormElement }): void {
    event.preventDefault();
    submitted = JSON.stringify(Object.fromEntries(new FormData(event.currentTarget)));
  }
</script>

<h1 class="sr-only">Textarea</h1>

<Tile
  title="Grows with its text"
  description="Never shorter than rows lines, never taller than maxRows; past that the text scrolls inside the box. There is no resize handle."
>
  <div class="grid gap-4 sm:grid-cols-2">
    <Textarea label="Description" bind:value={description} placeholder="Three rows when empty" />
    <Textarea label="Message" bind:value={message} rows={2} maxRows={6} />
    <Textarea label="Fixed height" rows={5} maxRows={5} placeholder="rows and maxRows are both 5" />
    <Textarea label="Past maxRows" value={long} />
  </div>
  <div class="mt-3 flex gap-2">
    <Button size="sm" onclick={() => (message += "\nAnother line")}>Add a line from outside</Button>
    <Button size="sm" onclick={() => (message = "")}>Empty it</Button>
  </div>
</Tile>

<Tile
  title="One row"
  description="A one-row textarea is exactly as tall as a text input of the same size."
>
  <div class="grid gap-3">
    {#each sizes as size (size)}
      <div class="flex items-start gap-2">
        <Textarea
          label="Reply {size}"
          labelPlacement="hidden"
          placeholder="rows=1, size {size}"
          rows={1}
          {size}
          class="flex-1"
        />
        <TextInput
          label="Input {size}"
          labelPlacement="hidden"
          placeholder="An input, size {size}"
          {size}
          class="flex-1"
        />
        <Button {size}>Send</Button>
      </div>
    {/each}
  </div>
</Tile>

<Tile
  title="Limit and counter"
  description="Typing and pasting stop at the limit. The counter takes the invalid tone there."
>
  <div class="grid gap-4 sm:grid-cols-2">
    <Textarea label="Bio" maxlength={80} counter rows={2} />
    <Textarea label="Notes" counter rows={2} placeholder="A count with no limit" />
  </div>
</Tile>

<Tile
  title="Label placement"
  description="A floating label is always floated here: a box of several lines has no one line for it to rest on. Beside the box, the label stands at the first line."
>
  <div class="grid gap-4 [--ui-field-label-width:7rem] sm:grid-cols-2">
    {#each placements as labelPlacement (labelPlacement)}
      <Textarea
        label="Comment"
        {labelPlacement}
        rows={2}
        placeholder="placement: {labelPlacement}"
        description="Shown to the supplier"
        required
      />
    {/each}
    <Textarea label="One row, floating" labelPlacement="floating" rows={1} />
    <TextInput label="An input, floating" labelPlacement="floating" value="For comparison" />
  </div>
</Tile>

<Tile title="States" description="Read-only still sizes to its content.">
  <div class="grid gap-4 sm:grid-cols-2">
    <Textarea label="Disabled" value="Not for now" rows={2} disabled />
    <Textarea
      label="Read-only"
      value={"Line one\nLine two\nLine three\nLine four"}
      rows={2}
      readonly
    />
    <Textarea label="Invalid" value="x" rows={2} error="Write at least ten characters" />
    <Textarea label="With a description" rows={2} description="Markdown is not supported" />
  </div>
</Tile>

<Tile
  title="Change and commit"
  description="Enter inserts a line break, so only leaving the field commits."
>
  <div class="grid gap-3 sm:max-w-sm">
    <Textarea
      label="Comment"
      rows={2}
      onvaluechange={(text) => log(`change ${JSON.stringify(text)}`)}
      onvaluecommit={(text, { reason }) => log(`commit ${JSON.stringify(text)} (${reason})`)}
    />
    <ol class="text-ui-xs text-ui-muted">
      {#each events as line, index (index)}
        <li>{line}</li>
      {/each}
    </ol>
  </div>
</Tile>

<Tile title="In a form" description="Reset restores the text and the height.">
  <form class="grid gap-3 sm:max-w-sm" onsubmit={submit}>
    <Textarea label="Message" name="message" value={"Dear supplier,\n\nThank you."} />
    <div class="flex gap-2">
      <Button type="submit" variant="primary">Send</Button>
      <Button type="reset">Reset</Button>
    </div>
    <p class="text-ui-sm text-ui-muted">Submitted: {submitted || "nothing yet"}</p>
  </form>
</Tile>
