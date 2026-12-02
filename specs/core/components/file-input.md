# FileInput

Status: Approved · Tier 1.x · Phase 6 · v0: new

## Purpose

Choose files from the device, or drop them onto the control, and see what
was chosen before the form is sent: attachments, an import file, a logo.

It collects files and submits them with a form. It does not upload:
sending files somewhere, showing progress and retrying are the
application's job.

Use something else when:

| Need                                  | Use                                               |
| ------------------------------------- | ------------------------------------------------- |
| Showing files that are already stored | The application's own list; they are not `File`s. |
| Picking an image and cropping it      | Out of scope for core.                            |

## Anatomy

`FileInput` is a field, so it has the
[field contract's](../../conventions.md#8-the-field-contract) parts
(`field.label`, `field.marker`, `field.error`, `field.description`) plus:

| Part      | `data-ui`              | Element               | Notes                                                  |
| --------- | ---------------------- | --------------------- | ------------------------------------------------------ |
| Root      | `file-input`           | `<div>`               | The field wrapper. Takes `class`.                      |
| Control   | `file-input.control`   | `<div>`               | The drop zone: a dashed box with the icon and prompt.  |
| Input     | `file-input.input`     | `<input type="file">` | Invisible, covering the drop zone. The target element. |
| Icon      | `file-input.icon`      | wrapper               | Decorative.                                            |
| Prompt    | `file-input.prompt`    | `<span>`              | "Drop files here or choose files". Text from config.   |
| List      | `file-input.list`      | `<ul>`                | The chosen files. Only when there are any.             |
| Item      | `file-input.item`      | `<li>`                | One file.                                              |
| Item name | `file-input.item-name` | `<span>`              |                                                        |
| Item size | `file-input.item-size` | `<span>`              |                                                        |
| Remove    | `file-input.remove`    | `<button>`            | One per file.                                          |

## API

### Types

```ts
type FileRejectReason = "type" | "size" | "limit";

interface FileRejection {
  file: File;
  reason: FileRejectReason;
}
```

### Props

Rest props go to the native `<input>`. The props type extends
`HTMLInputAttributes`, minus the redefined names and the attributes of
other input types. `capture` and `form` pass through.

**From the field contract**, unchanged: `label`, `labelPlacement`,
`description`, `error`, `invalid`, `required`, `disabled`, `readonly`,
`name`, `size`, `id`, `class`, `classes`, `ref`.

`labelPlacement`: a group control. The default comes from config;
`floating` renders as `top`. Not taken: `placeholder`, `icon`, `leading`,
`trailing`.

**Redefined HTML names**: `value` (the list of files, not the browser's
fake path string), `size` (the shared `Size`). `multiple` and `accept` keep
their HTML meaning. `required` is the field contract's prop and is not
rendered as the native attribute.

**Its own:**

| Prop           | Type                                                                                                                                                | Default       | Notes                                                                                                            |
| -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- | ------------- | ---------------------------------------------------------------------------------------------------------------- |
| `value`        | `File[]`                                                                                                                                            | `[]`          | Bindable. A list in both modes; without `multiple` it holds at most one. `undefined` is read as `[]`.            |
| `defaultValue` | `File[]`                                                                                                                                            | initial value | Reset target.                                                                                                    |
| `multiple`     | `boolean`                                                                                                                                           | `false`       | Several files. Choosing again adds to the list instead of replacing it.                                          |
| `accept`       | `string`                                                                                                                                            | —             | The HTML attribute: file extensions and media types. Filters the system dialog and is enforced on dropped files. |
| `maxSize`      | `number`                                                                                                                                            | —             | Largest file accepted, in bytes.                                                                                 |
| `maxFiles`     | `number`                                                                                                                                            | —             | Most files accepted, with `multiple`.                                                                            |
| `classes`      | field parts (`label`, `marker`, `description`, `error`) plus `control`, `input`, `icon`, `prompt`, `list`, `item`, `itemName`, `itemSize`, `remove` | —             |                                                                                                                  |
| `ref`          | `HTMLInputElement \| null`                                                                                                                          | `null`        | Bindable. The native input.                                                                                      |

### Snippets

| Snippet | Argument           | Replaces                                                                                                                       |
| ------- | ------------------ | ------------------------------------------------------------------------------------------------------------------------------ |
| `file`  | `{ file, remove }` | The content of one row of the list: a thumbnail, an upload state. The row stays; call `remove()` from a custom remove control. |

### Callbacks

| Callback        | Arguments                       | Notes                                                                          |
| --------------- | ------------------------------- | ------------------------------------------------------------------------------ |
| `onvaluechange` | `(files, { added, removed })`   | `added` and `removed` are the files this change brought in or took out.        |
| `onvaluecommit` | `(files, { added, removed })`   | Fires together with each change.                                               |
| `onreject`      | `(rejections: FileRejection[])` | Files that were chosen or dropped and not accepted. See [Refusals](#refusals). |

### Exported methods

| Method    | Notes                     |
| --------- | ------------------------- |
| `focus()` | Focuses the native input. |

## Behavior

### Choosing

- Pressing the drop zone, or `Enter` or `Space` on it, opens the system's
  file dialog. The dialog is the operating system's and is the one
  browser-drawn surface the library cannot replace.
- Dropping files on the drop zone adds them. While files are dragged over
  it, the zone shows that it will accept them (`data-dragging`). Dropped
  folders are ignored; dragging something that is not a file shows no cue.
- Without `multiple`, a newly chosen or dropped file replaces the current
  one; dropping several keeps the first.
- With `multiple`, new files are added to the end of the list. A file that
  is already in the list (same name, size and modification time) is not
  added twice.
- Choosing the same file again after removing it works.

### Refusals

Files that are not accepted are left out of `value` and reported once
through `onreject`. They are never dropped silently: the user is told
which files were refused and why, in text.

- If the consumer passes `error`, that is what is shown; the control adds
  nothing of its own.
- Otherwise the control shows a default message from config labels in its
  error slot, naming each refused file with its reason, and announces it
  with the field's label through the
  [announcer](../engines/announcer.md). The message stays until the next
  change to the list. It is a message only: the field is not marked
  `invalid` by it.

The reasons:

| Reason  | When                                                                                                                |
| ------- | ------------------------------------------------------------------------------------------------------------------- |
| `type`  | The file does not match `accept`. Checked for drops and for dialogs alike, since a dialog's filter can be bypassed. |
| `size`  | The file is larger than `maxSize`.                                                                                  |
| `limit` | The list already holds `maxFiles` files. Earlier files in the same batch are accepted first.                        |

### The list

- Each chosen file is a row with its name, its size in the config locale
  ([formatting engine](../engines/formatting.md#numbers)) and a remove
  button. A long name is cut off in the middle, keeping the extension
  visible.
- Removing a file takes it out of `value` and of what will be submitted.
- The drop zone stays visible above the list in both modes, so the
  control's tab stop never moves. Without `multiple`, choosing or dropping
  again replaces the one file in the list.
- The `file` snippet replaces a row's content, for a preview or for the
  application's upload progress.

### The native input stays in step

`value` and the native input's own file list always hold the same files,
whichever side changed: a drop, a removal, a reset, or the consumer
assigning `value`. That is what makes the control submit with a native
form.

### States

- `disabled`: not focusable; the dialog does not open; drops are ignored;
  rows have no remove buttons; not submitted.
- `readonly`: focusable; nothing can be added or removed; is submitted.
- `invalid`: the drop zone takes the invalid style; the error text is
  linked.
- `required`: at least one file. Marked and announced by the component,
  enforced by validation.

### Small screens and touch

- On coarse pointers the prompt drops the mention of dragging and reads as
  a plain "Choose files".
- The whole drop zone is the hit area. Remove buttons keep a 44 px hit
  area.
- `capture` passes through, for forms that want the camera.

### Server rendering

Files exist only in the browser. The control renders empty on the server
whatever `value` holds, and hydrates empty.

## Keyboard

| Where         | Key              | Action                                                                                                     |
| ------------- | ---------------- | ---------------------------------------------------------------------------------------------------------- |
| Drop zone     | `Enter`, `Space` | Opens the system file dialog.                                                                              |
| Drop zone     | `Tab`            | Moves to the first remove button, then on through the list, then out.                                      |
| Remove button | `Enter`, `Space` | Removes that file. Focus moves to the next row's remove button, else the previous one, else the drop zone. |

The drop zone and every remove button are tab stops: removing a file has
no key on the drop zone itself
([field engine](../engines/field.md#box-controls)).

## Accessibility

- The native file input is the focusable control. It is named by the
  field label and described by the error, the description and the prompt.
- `aria-invalid` reflects the state. A file input's role has no
  `aria-required`, so a required control adds the visually hidden text
  `labels.field.requiredText` to its label
  ([field engine](../engines/field.md#marker)).
- The focus ring is drawn on the drop zone while the input has keyboard
  focus.
- The list is a `<ul>` named from config. Each remove button is named
  "Remove" plus the file's name.
- After files are added or removed, the new number of files is announced
  politely, and so is a refusal: the consumer's `error` when one is set,
  else the control's default message ([Refusals](#refusals)). Both go
  through the [announcer](../engines/announcer.md).
- The drag cue is visual; dropping is never the only way to add a file.
- The drop zone's dashed boundary meets 3:1 and stays visible in
  forced-colors mode.

## Forms

- With a `name`, the native input carries it and submits the files in
  `value`, in order. The form must be `multipart/form-data`; a control
  with a `name` in a form of another encoding warns in development.
- With no files it submits what a native file input submits: one empty
  file entry ([field engine](../engines/field.md#form-participation)).
- `disabled` removes it from the submission; `readonly` does not.
- A form reset returns it to `defaultValue`, or to the value it mounted
  with: in practice, to no files.

## Styling hooks

**Attributes**: `data-ui` on every part as listed under Anatomy. On the
root: the [field attributes](../engines/field.md#attributes);
`data-filled` while there are files; `data-multiple`. On the control:
`data-dragging` while files are dragged over it.

**Recipe** (`recipes.fileInput`): `base`; `sizes.sm` / `md` / `lg`;
`parts.control`, `input`, `icon`, `prompt`, `list`, `item`, `itemName`,
`itemSize`, `remove`.

Shared recipes: `field`; `pressable` for the remove buttons. The drop zone
is not the shared `control` box: it is taller and dashed, and reads as a
target, not as a text field.

**Component tokens**: `--ui-file-input-min-height` (the drop zone).

## Configuration

- `defaults.FileInput` — default props.
- Labels: `labels.fileInput.prompt` ("Drop files here or choose files"),
  `promptSingle` ("Drop a file here or choose a file"), `choose` ("Choose
  files", the prompt on coarse pointers), `chooseSingle` ("Choose a
  file"), `files` ("Chosen files", the list's name), `remove`
  (`(name) => "Remove " + name`), `count`
  (`(count) => count + " files chosen"`), and the default refusal messages
  `rejectedType` (`(name) => "report.exe: this file type is not allowed"`),
  `rejectedSize` (`(name, max) => "scan.pdf is larger than 5 MB"`) and
  `rejectedLimit` (`(max) => "No more than 3 files"`).
- Icons: `upload`, `close`.

## Usage sketches

```svelte
<FileInput label="Attachments" multiple bind:value={files} name="attachments" />

<FileInput
  label="Price list"
  description="CSV or Excel, up to 5 MB"
  accept=".csv,.xlsx"
  maxSize={5 * 1024 * 1024}
  bind:value={file}
  onreject={(rejections) => (error = messageFor(rejections))}
  onvaluechange={() => (error = undefined)}
  {error}
  required
/>
```

```svelte
<!-- Rows with the application's upload state; or pass file={uploadRow} -->
<FileInput label="Photos" multiple accept="image/*" bind:value={photos}>
  {#snippet file({ file, remove })}
    <UploadRow {file} progress={progressOf(file)} oncancel={remove} />
  {/snippet}
</FileInput>
```

## Decisions

- **A real file input underneath.** It gives the system dialog, native
  form submission and the right announcement for free, and it is the only
  way a file reaches a form without script.
- **`value` is `File[]` in both modes.** The platform's own file list is
  always a list, and one shape keeps `onvaluechange`, the `file` snippet
  and the consumer's code the same whether one or several files are
  allowed. This differs from [`Listbox`](./listbox.md), where the single
  value is a scalar that forms and bindings treat differently.
- **Choosing again adds, with `multiple`.** The native input replaces the
  whole selection, which loses files the moment the user goes back for one
  more.
- **Refusals are a callback, with a default message when nobody else says
  anything**, as on [`TagsInput`](./tags-input.md#decisions): the wording
  belongs to the application and a consumer's `error` always wins, but a
  file that silently fails to appear fails error identification (WCAG
  3.3.1), so without an `error` the control shows and announces a default
  message from config.
- **`accept` is enforced, not only passed on.** A drop bypasses the
  dialog's filter, and some dialogs let the user switch it off.
- **No uploading.** Where files go, when, and what a failure means differ
  per application. The `file` snippet is the place to show that state.
- **A drop zone only in 1.x.** A compact, button-shaped form is FI1.
- **New names**: `maxSize`, `maxFiles`, `onreject` and the `file` snippet
  are outside the shared vocabulary. `onreject` is shared with
  `TagsInput`.

## Acceptance checklist

- [ ] Renders label, drop zone, error and description per the field
      contract; the `id` lands on the native input.
- [ ] Pressing the zone, `Enter` and `Space` open the system dialog.
- [ ] Dropping files adds them; the zone shows a cue only while files are
      dragged over it.
- [ ] Without `multiple`, a new file replaces the old one; with it, files
      accumulate and exact repeats are skipped.
- [ ] `accept`, `maxSize` and `maxFiles` refuse files from the dialog and
      from drops alike; `onreject` reports each with its reason; the
      consumer's `error` is shown when set, otherwise the default message
      naming each refused file is shown and announced, and cleared by the
      next change.
- [ ] Rows show name and localized size; remove works; focus moves as
      specified after a removal.
- [ ] `bind:value` works both ways; assigning `value` from outside
      (including `[]`) updates the native input.
- [ ] A native multipart form submit carries exactly the files in `value`,
      after additions, removals and a drop, in Chromium, Firefox and
      WebKit.
- [ ] A form of another encoding warns in development.
- [ ] Form reset restores the reset target.
- [ ] `disabled` and `readonly` behave per the conventions table.
- [ ] Named and described correctly; the count is announced after a
      change; a required control is announced as required.
- [ ] The `file` snippet works inline and as an attribute.
- [ ] Coarse pointer: the plain prompt, the whole zone as hit area, 44 px
      remove buttons.
- [ ] Renders empty on the server and hydrates without warnings.
- [ ] Light and dark; both densities; forced-colors mode.

## Open questions

| #   | Question                                                                              | Leaning                                                                                                                         |
| --- | ------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| FI1 | Should there be a compact form (a button and the list, no drop zone) for dense forms? | Yes, as a `variant`, once a form needs it. The drop zone alone is enough to ship 1.x.                                           |
| FI2 | Should the control show files that are already stored (not `File`s) in the same list? | No. Stored files have their own actions (open, replace, delete on the server); mixing them in makes `value` two kinds of thing. |
| FI3 | Should dropping anywhere on the page be accepted, with a page-wide cue?               | No. That is an application-level decision; core's drop target is the control.                                                   |
