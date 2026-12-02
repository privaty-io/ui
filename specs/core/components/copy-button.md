# CopyButton

Status: Approved · Tier 1.x · Phase 6 · v0: new

## Purpose

A button that copies a piece of text to the clipboard and confirms that it
did: an id, an API key, a link, a code sample. It is a
[`Button`](./button.md), or an [`IconButton`](./icon-button.md) when it has
no visible text, with the copying, the confirmation and the failure
handling built in.

Use something else when:

| Need                                                 | Use                                                           |
| ---------------------------------------------------- | ------------------------------------------------------------- |
| Copying is one step of a larger action               | `Button`, with the project's own handler.                     |
| Showing code with a copy action                      | `CodeBlock` ([later](./later.md#codeblock)), which uses this. |
| Copying something other than text (an image, a file) | `Button`, with the project's own handler.                     |

## Anatomy

| Part    | `data-ui`             | Element    | Notes                                                           |
| ------- | --------------------- | ---------- | --------------------------------------------------------------- |
| Root    | `copy-button`         | `<button>` | The target element. Square in the icon-only form.               |
| Icon    | `copy-button.icon`    | wrapper    | The `copy` icon; the `check` icon while confirming. Decorative. |
| Label   | `copy-button.label`   | `<span>`   | The `children`. Absent in the icon-only form.                   |
| Spinner | `copy-button.spinner` | wrapper    | Replaces the icon while the text is being fetched.              |

In the icon-only form the tooltip is a [`Tooltip`](./tooltip.md) and
carries that component's hooks, not parts of this one.

## API

### Types

`ButtonVariant` and `ButtonTone` come from [`Button`](./button.md#types).
The icon-only form does not take the `text` variant, as on `IconButton`.

### Props

Rest props go to the `<button>`. The props type extends
`HTMLButtonAttributes`, minus `type` (always `"button"`).

| Prop       | Type                                          | Default                   | Notes                                                                                                      |
| ---------- | --------------------------------------------- | ------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `text`     | `string \| (() => string \| Promise<string>)` | required                  | What is copied. A function is called when the button is pressed, for text that is costly or must be fresh. |
| `label`    | `string`                                      | `labels.copyButton.label` | The accessible name in the icon-only form, and its tooltip's text.                                         |
| `children` | `Snippet`                                     | —                         | Visible text. Without it the button is icon-only.                                                          |
| `tooltip`  | `boolean`                                     | `true`                    | Icon-only form: shows `label` in a tooltip, as `IconButton` does.                                          |
| `duration` | `number`                                      | `2000`                    | How long the confirmation (or the failure notice) stays, in milliseconds.                                  |
| `variant`  | `ButtonVariant`                               | `"ghost"`                 | As `Button`.                                                                                               |
| `tone`     | `ButtonTone`                                  | `"neutral"`               | As `Button`.                                                                                               |
| `size`     | `Size`                                        | from density              | As `Button`; the icon-only form is square.                                                                 |
| `disabled` | `boolean`                                     | `false`                   | Native `disabled`.                                                                                         |
| `class`    | `ClassValue`                                  | —                         | Root.                                                                                                      |
| `classes`  | parts: `icon`, `label`, `spinner`             | —                         |                                                                                                            |
| `ref`      | `HTMLButtonElement \| null`                   | `null`                    | Bindable.                                                                                                  |

There is no `icon` prop: the icon is the component's own and comes from
config. There is no `loading` prop: the button is busy by itself while a
`text` function's promise is pending.

### Snippets

Only `children`.

### Callbacks

| Callback    | Arguments              | Notes                                                                              |
| ----------- | ---------------------- | ---------------------------------------------------------------------------------- |
| `oncopied`  | `(text: string, {})`   | The text is on the clipboard.                                                      |
| `onfailure` | `(error: unknown, {})` | Copying failed, or the `text` function threw or rejected. See [Failure](#failure). |

Native handlers pass through to the `<button>`. A consumer's `onclick` runs
as well as the copying.

### Exported methods

None. Focus it through `ref`.

## Behavior

Everything under [`Button` → Behavior](./button.md#behavior) that concerns
activation, the disabled state, touch targets and resolving `variant` and
`size` from a surrounding [`ButtonGroup`](./button-group.md) applies. The
icon-only form behaves as an [`IconButton`](./icon-button.md#behavior):
square, with the tooltip. In addition:

### Copying

1. The user activates the button.
2. If `text` is a function it is called. While a promise it returned is
   pending the button is busy exactly as a `Button` with a pending click
   handler: further activations are ignored and the spinner appears after
   the spinner delay.
3. The text is written to the clipboard as plain text.
4. On success the confirmation starts and `oncopied` is called.

An empty string is copied like any other text.

### Confirmation

- The icon changes from `copy` to `check` for `duration`, then changes
  back. The button does not change size.
- In the icon-only form the tooltip shows `labels.copyButton.copied` for
  the same time, opening if it was not already showing: the pointer or the
  focus is on the button, since the user just pressed it. On touch there is
  no tooltip and the icon is the signal.
- Pressing the button again while it is confirming copies again and
  restarts the confirmation.
- "Copied" is announced once ([Accessibility](#accessibility)).

### Failure

Copying can fail: the page is not in a secure context, the browser refused
permission, the document lost focus, or the `text` function threw or
rejected.

- The icon does not change to `check`. Nothing claims a copy that did not
  happen.
- For `duration`, the icon-only form's tooltip shows
  `labels.copyButton.failed`, and the failure is announced.
- `onfailure` is called with the error.
- When no `onfailure` is given, the error is not swallowed: it is rethrown
  so that it reaches the page's own error handling, as a rejected click
  handler does on a `Button`.

### Small screens and touch

As `Button`: a hit area of at least 44 by 44 px on coarse pointers. No
tooltip on touch.

## Keyboard

| Key                | Action                                               |
| ------------------ | ---------------------------------------------------- |
| `Enter`, `Space`   | Copies.                                              |
| `Tab`, `Shift+Tab` | Moves focus to and from the button.                  |
| `Escape`           | Icon-only form: hides the tooltip, if it is showing. |

While the text is being fetched, `Enter` and `Space` do nothing.

## Accessibility

- A native `<button>`. With `children` its name is that text; in the
  icon-only form it is `label`, through `aria-label`.
- **The name does not change while confirming.** A name that flipped to
  "Copied" and back would be re-read on a focused button and lost on one
  that is not focused.
- The confirmation is announced politely through the
  [announcer](../engines/announcer.md): `labels.copyButton.copied`. A
  failure is announced the same way with `labels.copyButton.failed`.
- The icon, the check mark and the spinner are hidden from assistive
  technology.
- While the text is being fetched the button is `aria-busy="true"` and
  `aria-disabled="true"` and stays focusable, as a loading `Button`.
- The tooltip in the icon-only form repeats the name for sighted users and
  is not wired as a description, as on `IconButton`.
- The check mark is not the only signal: the announcement carries it for
  screen-reader users, and the tooltip text for sighted users of the
  icon-only form.
- Development warning: an icon-only button with an empty `label`.

## Forms

None. It is always `type="button"` and never submits or resets a form.

## Styling hooks

**Attributes on the root**: `data-ui="copy-button"`, `data-variant`,
`data-tone`, `data-size` (when `size` is set), `data-loading` (while the
text is being fetched), `data-copied` (while confirming), `data-failed`
(while the failure notice shows), `data-icon-only` (without `children`).

**Recipe** (`recipes.copyButton`). The colors and states of each variant
and tone come from [`recipes.button`](./button.md#styling-hooks) and the
shared `pressable` recipe; the icon-only form takes its shape from
[`recipes.iconButton`](./icon-button.md#styling-hooks). This recipe adds
only what differs:

| Key                                          | Styles                           |
| -------------------------------------------- | -------------------------------- |
| `base`                                       | The change between the two icons |
| `parts.icon`, `parts.label`, `parts.spinner` | The parts                        |

**Component tokens**: none of its own. It reads `--ui-button-radius`.

## Configuration

- `defaults.CopyButton` — default props (`duration`, `variant`).
- Labels: `labels.copyButton.label` ("Copy"), `labels.copyButton.copied`
  ("Copied"), `labels.copyButton.failed` ("Could not copy").
- Icons: `copy`, `check`, `spinner`.

## Usage sketches

```svelte
<!-- Icon only, next to a value -->
<code>{order.id}</code>
<CopyButton text={order.id} label="Copy order id" />

<!-- With visible text -->
<CopyButton text={shareUrl} variant="secondary">Copy link</CopyButton>

<!-- Text that is fetched when asked for -->
<CopyButton
  text={() => createApiKey(project)}
  label="Create and copy a new key"
  oncopied={() => (keyCreated = true)}
  onfailure={(error) => report(error)}
/>
```

## Decisions

- **Its own component, moved up from the later tier** (D24). Copying an
  id or a link is in almost every admin screen, and each hand-written
  version gets the confirmation or the failure case slightly wrong.
- **`text`, not `value`.** In the shared vocabulary `value` is the data a
  control holds and is bindable, and on a native button it is the form
  value. What is copied is neither, so it gets its own name.
- **`oncopied`, not `oncopy`.** `copy` is the DOM's clipboard event and
  would be confused with it.
- **Failure is shown, announced and reported.** A copy button that
  silently does nothing leaves the user pasting stale content somewhere
  else. Without an `onfailure` handler the error still surfaces.
- **The name stays the same while confirming**, and the confirmation is an
  announcement. See Accessibility.
- **Pending is automatic.** A `text` function that returns a promise makes
  the button busy, the same idea as `Button` (D16); there is no `loading`
  prop to keep in step.
- **Plain text only.** Rich content and files have formats and fallbacks
  that a one-prop component cannot choose well.
- **`duration` is a prop, not a token.** Script has to know it as a number
  ([tokens](../foundations/tokens.md#motion)).

## Acceptance checklist

- [ ] Pressing copies `text` as plain text; a function is called at press
      time; an empty string is copied.
- [ ] On success: the icon is `check` for `duration` and then `copy`
      again; `oncopied` receives the text; "Copied" is announced once.
- [ ] Icon-only form: square, named by `label`, tooltip as on
      `IconButton`; the tooltip reads "Copied" while confirming and is
      absent on touch.
- [ ] The accessible name is the same before, during and after the
      confirmation.
- [ ] A pending `text` promise: busy as a `Button`, second activation
      ignored, spinner after the delay.
- [ ] Failure (insecure context, permission refused, a throwing or
      rejecting `text` function): no check mark, the failure text shown and
      announced, `onfailure` called; without `onfailure` the error reaches
      the page.
- [ ] Pressing again while confirming copies again and restarts the
      confirmation.
- [ ] Resolves `variant` and `size` from a `ButtonGroup`; all variants,
      tones and sizes render as the matching `Button`.
- [ ] Always `type="button"`; inside a form it never submits.
- [ ] Rest props, native handlers and attachments reach the `<button>`;
      `ref` is the `<button>`.
- [ ] Hit area of at least 44 px on a coarse pointer.

## Open questions

| #    | Question                                                                                             | Leaning                                                                                                        |
| ---- | ---------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| CPB1 | Should the text form show the confirmation in words too ("Copied" replacing the label for a moment)? | No. Replacing the text changes the button's width and its name. The icon and the announcement are enough.      |
| CPB2 | Where the asynchronous clipboard interface is unavailable, should there be a fallback?               | Verify when building. If every supported browser has it in a secure context, the failure path covers the rest. |
