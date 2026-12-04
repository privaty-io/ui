<script lang="ts">
  import {
    Button,
    Dialog,
    type LabelPlacement,
    type Size,
    TagsInput,
    TextInput,
    Tile,
  } from "@privaty/ui";
  import AtSign from "@lucide/svelte/icons/at-sign";
  import Globe from "@lucide/svelte/icons/globe";
  import Hash from "@lucide/svelte/icons/hash";

  const placements: LabelPlacement[] = ["top", "floating", "start", "end", "hidden"];
  const sizes: Size[] = ["sm", "md", "lg"];

  let keywords = $state(["design", "tokens"]);
  let events = $state<string[]>([]);
  let emails = $state<string[]>([]);
  let emailError = $state<string>();
  let domains = $state(["example.com", "privaty.dev"]);
  let many = $state(
    [
      "accessibility",
      "forms",
      "layers",
      "tables",
      "tokens",
      "a tag whose text is long enough to be cut off at the edge of its box",
    ].concat(Array.from({ length: 8 }, (_, index) => `tag-${index + 1}`)),
  );
  let inDialog = $state<string[]>([]);
  let submitted = $state("");

  const isEmail = (text: string): boolean => /^[^\s@]+@[^\s@]+\.[^\s@]+$/u.test(text);

  function note(line: string): void {
    events = [line, ...events].slice(0, 5);
  }

  function submit(event: SubmitEvent): void {
    event.preventDefault();
    if (!(event.currentTarget instanceof HTMLFormElement)) return;
    submitted = JSON.stringify([...new FormData(event.currentTarget).entries()]);
  }
</script>

<h1 class="sr-only">TagsInput</h1>

<Tile
  title="Type a list"
  description="Enter or a comma turns what was typed into a tag, and so does leaving the field. Backspace in the empty field takes the last one away, and the left arrow goes to the tags. Try a value that is already there."
>
  <div class="grid gap-x-6 gap-y-3 sm:grid-cols-2">
    <TagsInput
      label="Keywords"
      description="Separate them with a comma"
      placeholder="Add a keyword"
      bind:value={keywords}
      onvaluechange={(_, { action, tags }) => {
        note(`${action}: ${tags.join(", ")}`);
      }}
      onreject={(text, { reason }) => {
        note(`refused "${text}": ${reason}`);
      }}
    />
    <!-- The buttons stand above the log: a line that is added there would move them from
         under a press that has just left the field. -->
    <div class="text-ui-sm text-ui-muted">
      <div class="mb-2 flex gap-2">
        <Button size="sm" variant="secondary" onclick={() => (keywords = ["one", "two", "three"])}>
          Set to three
        </Button>
        <Button size="sm" variant="secondary" onclick={() => (keywords = [])}>Set to none</Button>
      </div>
      <p>value: {JSON.stringify(keywords)}</p>
      {#each events as line, index (index)}<p>{line}</p>{/each}
    </div>
  </div>
</Tile>

<Tile
  title="Checked values, and a limit"
  description="Addresses are lower-cased and checked, a space ends one too, and what is refused is said in the application's words. On the right the control says it itself: no more than three, and none twice."
>
  <div class="grid gap-x-6 gap-y-3 sm:grid-cols-2">
    <TagsInput
      label="Invite"
      icon={AtSign}
      placeholder="name@example.com"
      bind:value={emails}
      separators={[",", ";", " "]}
      maxTags={5}
      normalize={(text) => (isEmail(text.trim()) ? text.trim().toLowerCase() : null)}
      onreject={(text, { reason }) => {
        const said = {
          invalid: "is no e-mail address",
          duplicate: "is invited already",
          limit: "is one too many: five at most",
        };
        emailError = `${text} ${said[reason]}`;
      }}
      onvaluechange={() => (emailError = undefined)}
      oninput={() => (emailError = undefined)}
      error={emailError}
    />
    <TagsInput label="Three at most" maxTags={3} value={["one", "two"]} />
  </div>
</Tile>

<Tile
  title="Content of its own in a tag, and around the tags"
  description="The tag and its remove button stay; the snippet draws what is inside."
>
  <div class="grid gap-x-6 gap-y-3 sm:grid-cols-2">
    <TagsInput label="Allowed domains" bind:value={domains}>
      {#snippet tag({ tag })}
        <span class="flex items-center gap-1"><Globe class="size-3" /> {tag}</span>
      {/snippet}
    </TagsInput>
    <TagsInput label="Channels" value={["general"]} clearable={false}>
      {#snippet leading()}<Hash class="size-4" />{/snippet}
      {#snippet trailing()}<span class="text-ui-xs">max 10</span>{/snippet}
    </TagsInput>
  </div>
</Tile>

<Tile
  title="A box that grows"
  description="Tags and the input wrap onto more lines. The input takes what is left of its line and moves to the next when that is too little. A long tag is cut off."
>
  <div class="grid gap-x-6 gap-y-3 sm:grid-cols-2">
    <TagsInput label="Topics" bind:value={many} />
    <TagsInput label="Topics, floating" labelPlacement="floating" bind:value={many} />
  </div>
</Tile>

<Tile title="Label placement" description="A floating label rests in the box while it is empty.">
  <div class="grid gap-x-6 gap-y-3 sm:grid-cols-2">
    {#each placements as labelPlacement (labelPlacement)}
      <TagsInput label="Keywords, {labelPlacement}" {labelPlacement} placeholder="Add a keyword" />
    {/each}
    <TagsInput label="With tags, start" labelPlacement="start" value={["a", "b"]} />
  </div>
</Tile>

<Tile title="Sizes" description="An empty one is as tall as a text input of that size.">
  <div class="grid gap-x-6 gap-y-3 sm:grid-cols-3">
    {#each sizes as size (size)}
      <TagsInput label="Keywords, {size}" {size} value={["ui"]} />
    {/each}
    {#each sizes as size (size)}
      <TagsInput label="Empty, {size}" {size} />
    {/each}
    {#each sizes as size (size)}
      <TextInput label="Text input, {size}" {size} value="design" />
    {/each}
  </div>
</Tile>

<Tile
  title="States"
  description="Read-only can be focused, and nothing can be added or removed. Disabled cannot be focused. Neither has remove buttons."
>
  <div class="grid gap-x-6 gap-y-3 sm:grid-cols-2">
    <TagsInput label="Read-only" readonly value={["design", "tokens"]} />
    <TagsInput label="Disabled" disabled value={["design", "tokens"]} />
    <TagsInput label="Invalid" error="Add at least one keyword" />
    <TagsInput label="Required" required value={["design"]} />
  </div>
</Tile>

<Tile
  title="In a form, and in a dialog"
  description="One hidden input for each tag. What is typed and not yet a tag is not submitted, and Enter in the empty field submits. In the dialog, Escape empties the draft first."
>
  <div class="grid gap-6 sm:grid-cols-2">
    <form class="grid gap-4" onsubmit={submit}>
      <TagsInput label="Keywords" name="keywords" value={["design", "tokens"]} />
      <TagsInput label="Labels" name="labels" />
      <div class="flex gap-2">
        <Button type="submit">Submit</Button>
        <Button type="reset" variant="secondary">Reset</Button>
      </div>
      <output class="text-ui-sm text-ui-muted">{submitted}</output>
    </form>
    <div>
      <Dialog title="Tag this">
        {#snippet trigger({ props })}<Button {...props}>Open a dialog</Button>{/snippet}
        <TagsInput label="Tags" bind:value={inDialog} />
      </Dialog>
    </div>
  </div>
</Tile>
