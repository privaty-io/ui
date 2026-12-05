# Tooltip

Status: Built (2026-12-03) · Tier 1.0 · Phase 3 · v0: `Tooltip`, reworked

## Purpose

A short, non-interactive hint that appears next to an element on hover or
keyboard focus: what an icon button does, the full text of a truncated
label, the shortcut for an action.

Two forms:

- the `Tooltip` component, for content with markup (a `Kbd`, two lines)
- the `tooltip` attachment, for plain text on any focusable element

A tooltip never holds interactive content and never holds information the
user cannot do without: it does not appear on touch
([conventions §10](../../conventions.md#10-the-overlay-contract)).

Use something else when:

| Need                                  | Use                                                                              |
| ------------------------------------- | -------------------------------------------------------------------------------- |
| Content with links, buttons or a form | `Popover`                                                                        |
| Help the user needs on every device   | A field's `description`, or visible text                                         |
| A rich preview of a linked thing      | `HoverCard`                                                                      |
| Explaining why a control is disabled  | Visible text next to the control. A disabled control receives no hover or focus. |

## Anatomy

| Part    | `data-ui`        | Element        | Notes                                                                                                                                                                             |
| ------- | ---------------- | -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Trigger | —                | the consumer's | Rendered by the `trigger` snippet, or the element the attachment is on. Not wrapped.                                                                                              |
| Bubble  | `tooltip`        | `<div>`        | The root and target element. Lives in the top layer.                                                                                                                              |
| Holder  | `tooltip.holder` | `<span>`       | The attachment form only: the box its bubble is mounted into, beside the element. It takes no room (`display: contents`), is hidden from assistive technology, and is not styled. |

There is no arrow in 1.0.

## API

### Types

```ts
/** What the tooltip is to its trigger, for assistive technology. */
type TooltipRelation = "description" | "label" | "none";

type TooltipCloseReason = "hover" | "focus" | "escape" | "trigger";

interface TooltipOptions {
  placement?: Placement;
  offset?: number;
  openDelay?: number;
  closeDelay?: number;
  relation?: TooltipRelation;
  disabled?: boolean;
}

/** The attachment form. A null, undefined or empty text shows nothing. */
function tooltip(
  text: string | null | undefined,
  options?: TooltipOptions,
): Attachment<HTMLElement>;
```

### Props

Rest props go to the bubble.

| Prop              | Type                     | Default         | Notes                                                                                                                                          |
| ----------------- | ------------------------ | --------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `open`            | `boolean`                | `false`         | Bindable.                                                                                                                                      |
| `relation`        | `TooltipRelation`        | `"description"` | `description`: describes the trigger. `label`: is the trigger's name. `none`: purely visual, for a trigger that already carries the same text. |
| `disabled`        | `boolean`                | `false`         | The tooltip never opens and adds no ARIA link to the trigger. For a hint that only applies sometimes (text that is not truncated).             |
| `openDelay`       | `number`                 | `300`           | Milliseconds the pointer rests on the trigger before the tooltip shows. Keyboard focus shows it at once.                                       |
| `closeDelay`      | `number`                 | `100`           | Milliseconds before it hides after the pointer leaves. Long enough to move onto the bubble.                                                    |
| `placement`       | `Placement`              | `"top"`         | Overlay contract.                                                                                                                              |
| `offset`          | `number`                 | from theme      | Overlay contract.                                                                                                                              |
| `flip`            | `boolean`                | `true`          | Overlay contract.                                                                                                                              |
| `shift`           | `boolean`                | `true`          | Overlay contract.                                                                                                                              |
| `viewportPadding` | `number`                 | `8`             | Overlay contract.                                                                                                                              |
| `class`           | `ClassValue`             | —               | Bubble.                                                                                                                                        |
| `ref`             | `HTMLDivElement \| null` | `null`          | Bindable. The bubble; `null` while closed.                                                                                                     |

Not available, by design: `presentation`, `closeOnEscape`,
`closeOnOutsidePress`, `closeOnFocusOut`, `keepMounted`, `classes` (there
are no parts besides the root).

### Snippets

| Snippet    | Argument          | Notes                                                                                |
| ---------- | ----------------- | ------------------------------------------------------------------------------------ |
| `trigger`  | `{ props, open }` | Required. The [trigger contract](../../conventions.md#the-trigger-snippet).          |
| `children` | —                 | Required. The tooltip's content: text and simple inline markup. Nothing interactive. |

### Callbacks

| Callback       | Arguments                                | Notes                     |
| -------------- | ---------------------------------------- | ------------------------- |
| `onopenchange` | `(open, { reason: TooltipCloseReason })` | User-caused changes only. |

### Exported methods

None.

## Behavior

A tooltip is a **hint** layer ([layers](../engines/layers.md#kinds-of-layer)):
it blocks nothing, takes no focus, and is outside the overlay stack.

### Opening

- **Hover**: after the pointer has rested on the trigger for `openDelay`.
  Leaving before that cancels it.
- **Keyboard focus**: immediately, and only for focus that came from the
  keyboard. Focus caused by a press does not open it.
- **Grace period**: for a short time after a tooltip closes (about 300 ms),
  the next tooltip opens without delay, so sweeping along a toolbar shows
  each hint at once.
- One tooltip is visible at a time. Opening one closes the other.
- It does not open while another overlay opened from the same trigger (a
  menu, a popover) is open.

### Closing

| Cause                                                             | Reason    |
| ----------------------------------------------------------------- | --------- |
| The pointer leaves the trigger and the bubble, after `closeDelay` | `hover`   |
| Keyboard focus leaves the trigger                                 | `focus`   |
| `Escape`                                                          | `escape`  |
| The trigger is pressed or activated                               | `trigger` |

- **Hoverable.** The pointer can move from the trigger onto the bubble and
  stay there without the tooltip closing; `closeDelay` covers the gap
  between them.
- **Persistent.** It stays as long as the trigger is hovered or focused.
  There is no timeout.
- After the trigger is pressed, the tooltip stays away until the pointer
  has left and come back.
- It closes if the trigger is removed or becomes disabled.
- A tooltip never closes another overlay, and nothing but the causes above
  closes it.

### Position

Anchored to the trigger with the overlay contract's props, through the
[positioning engine](../engines/positioning.md): it flips and shifts at the
viewport edges, follows the trigger while anything scrolls, and is hidden
while the trigger is out of view. Long text wraps at the bubble's maximum
width.

### Touch and small screens

- Never shown on touch: neither a tap nor a long press opens it.
- Never a sheet; there is no `presentation`.
- With a hardware keyboard on a touch device, keyboard focus opens it as
  anywhere else.

### Motion

Fades in and out ([presence](../engines/presence.md#default-motion)).
Nothing moves, so reduced motion changes nothing.

### Server rendering

The trigger is rendered with its accessibility wiring, including the
visually hidden text the wiring points at (see
[Accessibility](#accessibility)); no bubble is rendered. The tooltip can
only open after hydration.

### The attachment form

```svelte
<button {@attach tooltip("Copy link")}>…</button>
```

- Same behavior, delays, position and look as the component.
- Takes `TooltipOptions`; anything omitted falls back to the same defaults
  the component uses.
- It adds its own listeners and merges into existing ARIA attributes, so it
  composes with handlers and with another overlay's trigger props on the
  same element. This is the form to use on an element that is already a
  `Menu` or `Popover` trigger.
- The element must be focusable, or keyboard users cannot reach the hint;
  development warning otherwise.
- An attachment runs when the element mounts in the browser, so nothing
  of the tooltip is in the server's markup: the ARIA wiring and the text
  for assistive technology exist only after hydration. The component form
  renders both on the server. Where the description must be there before
  script runs, use the component.
- The bubble is inserted next to the element it belongs to, not at the
  end of the document. It then inherits the theme, density and tokens of
  where it is used, and it works inside a modal, where anything appended
  to the body would be inert.

## Keyboard

| Where   | Key                | Action                                                                                                                                                |
| ------- | ------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| Trigger | focus by keyboard  | Shows the tooltip immediately.                                                                                                                        |
| Trigger | `Escape`           | Hides the tooltip. Focus stays. The key press is not consumed: it also reaches the layer underneath, so in a dialog the same press closes the dialog. |
| Trigger | `Tab`, `Shift+Tab` | Focus moves on; the tooltip hides.                                                                                                                    |
| Trigger | `Enter`, `Space`   | Activates the trigger as usual; the tooltip hides.                                                                                                    |

The bubble is never focusable and has no keys of its own.

## Accessibility

- Follows the ARIA tooltip pattern.
- The bubble has `role="tooltip"`.
- `relation="description"`: the trigger gets `aria-describedby` pointing at
  the tooltip's text.
- `relation="label"`: the trigger gets `aria-labelledby` instead. Use it
  only on a trigger with no name of its own.
- `relation="none"`: no ARIA link. For a trigger whose accessible name is
  already the same text (an `IconButton`'s `label`), so it is not read
  twice.
- **The text is available to assistive technology at all times**, not only
  while the bubble is visible (for the attachment form: at all times after
  hydration). A screen-reader user who never hovers gets
  the same description. Since the bubble is unmounted while closed, the
  ARIA link does not point at it: the component form keeps a visually
  hidden copy of the content next to the trigger for as long as the
  tooltip is mounted, and `aria-describedby` or `aria-labelledby` points
  at that copy. The attachment form, whose text is a plain string, sets
  `aria-description` (or `aria-label` for `relation="label"`) on the
  element and needs no extra node. Screen-reader support for
  `aria-description` is checked when building; where it falls short the
  attachment creates the same hidden node the component uses.
- A `disabled` tooltip, and an attachment given an empty string, add no
  ARIA link and no hidden text.
- Meets WCAG 1.4.13: dismissible (`Escape`), hoverable and persistent.
- The native `title` attribute is never used.
- Development warnings: interactive content inside the bubble; a trigger
  that received no props; `relation="label"` on a trigger that has text
  content.

## Forms

None.

## Styling hooks

**Attributes on the bubble**: `data-ui="tooltip"`, `data-state`,
`data-placement`.

**Recipe** (`recipes.tooltip`):

| Key    | Styles                                                                                                           |
| ------ | ---------------------------------------------------------------------------------------------------------------- |
| `base` | The inverse surface (`--ui-inverse`, `--ui-on-inverse`), radius, padding, text size, maximum width, shadow, fade |

It does not use the shared `popup` recipe: a tooltip is deliberately a
different surface from an interactive popup.

**Component tokens**: `--ui-tooltip-max-width`, `--ui-tooltip-offset`
(defaults to the global `--ui-popup-offset`).

## Configuration

- `defaults.Tooltip` — default props: `openDelay`, `closeDelay`,
  `placement` and `offset`. The attachment form reads the same defaults.
- Labels: none.
- Icons: none.

## Usage sketches

```svelte
<!-- Plain text: the attachment -->
<Button {@attach tooltip("Refreshes every 30 seconds")}>Refresh</Button>

<!-- Markup: the component -->
<Tooltip>
  {#snippet trigger({ props })}
    <Button {...props} icon={SaveIcon}>Save</Button>
  {/snippet}
  Save <Kbd>Ctrl</Kbd>
  <Kbd>S</Kbd>
</Tooltip>

<!-- Only when needed -->
<Tooltip disabled={!truncated} relation="none">
  {#snippet trigger({ props })}
    <span {...props} tabindex="0" class="truncate">{name}</span>
  {/snippet}
  {name}
</Tooltip>

<!-- On an element that is already another overlay's trigger -->
<Menu>
  {#snippet trigger({ props })}
    <IconButton
      {...props}
      icon={MoreIcon}
      label="More actions"
      {@attach tooltip("More actions", { relation: "none" })}
    />
  {/snippet}
  …
</Menu>
```

## Decisions

- **`relation` is an enumeration.** A tooltip can describe its trigger,
  name it, or merely repeat what it already says. A boolean could not
  express the third case, which is the common one for icon buttons.
- **Hoverable.** v0's bubble ignored the pointer, so it vanished when the
  pointer moved toward it. WCAG 1.4.13 requires the opposite. It is still
  not interactive.
- **`Escape` closes the tooltip and carries on.** The same press reaches
  the layer underneath, as the
  [layers engine](../engines/layers.md#dismissal) sets. A tooltip opens on
  keyboard focus, so if it swallowed the key, `Escape` would seem to do
  nothing on every tooltipped control in a dialog, and with
  `relation="none"` a screen-reader user would not even know a tooltip was
  the reason.
- **Not dismissible-by-prop.** `closeOnEscape` does not exist here:
  dismissal with `Escape` is an accessibility requirement.
- **The description outlives the bubble.** The visible bubble follows the
  overlay contract's mounting rule; the text that names or describes the
  trigger does not depend on it.
- **An attachment for plain text.** Most tooltips are one string. A
  component with two snippets for that is the kind of ceremony D2 rules
  out, and an attachment also composes with other trigger props, which a
  second props bag does not.
- **No `title`, no arrow, no touch.** Carried over from v0 and the
  conventions.
- Carried over from v0: keyboard focus shows it without delay; the default
  `openDelay` of 300 ms; `placement="top"`; built on the hint mode of the
  native popover mechanism where available, so it never dismisses an open
  popup.
- Changed from v0: the trigger bag is the shared opaque one (v0 handed out
  five named handlers and found its anchor through a wrapper element);
  `closeDelay`, the grace period, `open`, `relation` and `disabled` are
  new.
- **Focus that a closing layer hands back does not open the tooltip.** Found
  while building: `Escape` on a popover returned focus to its trigger with a
  visible ring, and the trigger's tooltip opened over the place the user had
  just left. The user did not go there, so the hint stays away until they do.
- **While one tooltip shows, the next opens without delay**, and for the grace
  period after it has closed. The spec named only the time after closing;
  along a toolbar the pointer reaches the next button while the last hint is
  still waiting out its `closeDelay`.
- **The component keeps a copy of its content in the page**, in a hidden
  element next to the trigger, which is what `aria-describedby` or `aria-
  labelledby` points at. The bubble itself exists only while it shows.
- **The attachment sets `aria-description`**, or `aria-label` with `relation:
  "label"`, and puts back what was there when it goes. It has no element to
  point at before its bubble exists.
- **The bubble is a manual popover**, shown beside its trigger. The attachment
  mounts it next to the element with the context of the component it was
  written in, so it has that component's config.
- **The attachment mounts its bubble into a box of its own.** It used to
  mount into the element's parent. Svelte listens for `click` on whatever a
  component is mounted into, and NVDA says "clickable" of everything inside
  an element that is listened on and is no control: "region, clickable,
  Save, button" for every button that shared a parent with a tooltipped
  one. The box is a `<span>` after the element that takes no room. It is
  `aria-hidden`, because the text is the element's description or name
  already, and with `relation: "none"` is meant to be said by nothing.
  (Corrected on 2026-12-05. Found with NVDA.)
- **An `IconButton` uses the bubble directly**, wired to nothing: its label is
  its name already.
- **The trigger's attributes are watched only while its tooltip shows.** A
  table can hold hundreds of triggers.

## Acceptance checklist

- [x] Opens after `openDelay` on hover; leaving earlier cancels.
- [x] Opens immediately on keyboard focus, and not on focus caused by a
      press.
- [x] Within the grace period, the next tooltip opens without delay.
- [x] Only one tooltip is visible at a time.
- [x] The pointer can move onto the bubble without it closing.
- [x] Closes on pointer leave, blur, `Escape` and trigger activation, each
      with its reason; `onopenchange` stays silent for prop changes.
- [x] `Escape` on a trigger inside a `Dialog` hides the tooltip and, with
      the same press, closes the dialog.
- [x] An open `Popover` or `Menu` is not closed by a tooltip opening.
      Tested with `Popover`. `Menu` is a later phase and uses the same stack.
- [x] Does not open on tap or long press.
      Tested with a synthetic touch pointer. Not tried on a touch screen.
- [x] `relation` wires `aria-describedby`, `aria-labelledby` or nothing,
      and the text is exposed to a screen reader that never opens the
      bubble.
      The wiring is tested. Heard on 2026-12-05: VoiceOver with WebKit and
      NVDA with Chromium and with Firefox say the text after the name, for
      the component ("Save, button, Saves the page Ctrl S") and for the
      attachment's `aria-description` alike.
- [x] `disabled` and an empty attachment text show nothing and add no ARIA
      link.
- [x] The attachment and the component look and behave the same, and the
      attachment composes with another overlay's trigger props.
- [x] Every placement positions correctly; flips and shifts at viewport
      edges; follows the trigger on scroll.
- [x] No bubble in server-rendered markup; hydrates without warnings.

## Open questions

| #   | Question                                                                                                                | Leaning                                                                                                                                                    |
| --- | ----------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| TT1 | The attachment runs outside component initialization. How does it get scoped config (default delays, recipe overrides)? | Requirement stands: it must match the component. Resolve at build; if scoped config cannot reach it, it uses the root config and that limit is documented. |
| TT2 | Should the library export a `mergeProps` helper, so two components' trigger bags can be combined on one element?        | Yes, as a small public utility, once a second case besides tooltips needs it. Until then the attachment covers it.                                         |
| TT3 | Is the grace period worth a prop?                                                                                       | No. It is a constant; nobody tunes it per tooltip.                                                                                                         |
