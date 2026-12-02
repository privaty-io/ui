# Avatar

Status: Approved · Tier 1.x · Phase 6 · v0: new

## Purpose

Stands for a person or an entity (a company, a team, a project): a picture
when there is one, initials when there is not.

Use something else when:

| Need                          | Use                                             |
| ----------------------------- | ----------------------------------------------- |
| A decorative or content image | A plain `<img>`                                 |
| A status next to a name       | [`Badge`](./badge.md)                           |
| An icon in a circle           | `Icon` with utility classes                     |
| A pressable user menu         | An `Avatar` inside a `Button` or `Menu` trigger |

## Anatomy

| Part     | `data-ui`         | Element  | Notes                                                                   |
| -------- | ----------------- | -------- | ----------------------------------------------------------------------- |
| Root     | `avatar`          | `<span>` | The target element. Carries the accessible name.                        |
| Image    | `avatar.image`    | `<img>`  | Only with `src`, and only until it fails. Always `alt=""`.              |
| Fallback | `avatar.fallback` | `<span>` | The initials, or the `icon`. Under the image; shown when there is none. |

## API

### Types

```ts
type AvatarVariant = "circle" | "square";
```

Extendable: `AvatarVariants`
([recipes](../foundations/recipes.md#typing-an-extension)).

### Props

Rest props go to the root. The props type extends
`HTMLAttributes<HTMLSpanElement>`.

| Prop       | Type                       | Default      | Notes                                                                                |
| ---------- | -------------------------- | ------------ | ------------------------------------------------------------------------------------ |
| `name`     | `string`                   | —            | Who or what this is. The accessible name, and the source of the initials.            |
| `src`      | `string`                   | —            | The picture.                                                                         |
| `initials` | `string`                   | from `name`  | Overrides the derived initials. One or two characters.                               |
| `icon`     | `IconSource`               | —            | Shown when there is no picture and no `name` (an unassigned slot, a system account). |
| `variant`  | `AvatarVariant`            | `"circle"`   | `circle` for people, `square` (rounded) for organizations and things.                |
| `size`     | `Size`                     | from density | The same height as a control of that size.                                           |
| `class`    | `ClassValue`               | —            | Root. A size utility here gives sizes outside the three.                             |
| `classes`  | parts: `image`, `fallback` | —            |                                                                                      |
| `ref`      | `HTMLSpanElement \| null`  | `null`       | Bindable.                                                                            |

### Snippets

None.

### Callbacks

None.

### Exported methods

None.

## Behavior

- **What is shown**, first match: the picture, once it has loaded; the
  initials; the `icon`; an empty tinted shape.
- **Initials** come from `name`: the first letter of the first word and of
  the last word, uppercased by the locale's rules; one letter for a
  one-word name. Letters are whole characters as a user sees them, so
  accented letters and non-Latin scripts are not cut in half.
- **Loading.** The fallback is visible underneath until the picture has
  loaded, so there is never a broken-image icon or an empty hole. A picture
  that fails to load is removed and the fallback stays. A new `src` starts
  over.
- **Shape.** The picture covers the shape and is cropped to it, centered.
- **Size.** Square, with the height of a control of the same `size`, so an
  avatar lines up with a button or an input next to it. The initials scale
  with it.
- **Not interactive.** No hover or focus styles. To make it pressable, put
  it inside a button, link or menu trigger, which then carries the name.
- **Decorative use.** Next to the same name in visible text, pass
  `aria-hidden="true"`: the avatar is then a picture only, with no role and
  no name.
- **Server rendering.** The fallback and the `<img>` are both rendered.
  Whether the picture loads is only known in the browser; a picture that
  failed before hydration is detected and removed after it.
- **Small screens and touch.** No special behavior.

## Keyboard

None.

## Accessibility

- With `name`: the root has `role="img"` and `aria-label` set to the name.
  The image has an empty `alt` and the initials are hidden from assistive
  technology, so the name is read once, not as "J D".
- With `aria-hidden="true"`: no role and no label.
- Without `name` and not hidden: development warning, unless `aria-label`
  or `aria-labelledby` is passed.
- The initials meet 4.5:1 against the fallback background.
- In forced-colors mode the shape has a visible border.

## Forms

None.

## Styling hooks

**Attributes on the root**: `data-ui="avatar"`, `data-variant`,
`data-size` (when `size` is set), `data-loaded` (the picture is showing).

**Recipe** (`recipes.avatar`):

| Key                             | Styles                                                                         |
| ------------------------------- | ------------------------------------------------------------------------------ |
| `base`                          | The square box, clipping, the fallback's soft background (`--ui-neutral-soft`) |
| `sizes.sm` / `md` / `lg`        | Width and height from the control heights; text size                           |
| `variants.circle` / `square`    | The radius: `--ui-radius-pill` or `--ui-radius-control`                        |
| `parts.image`, `parts.fallback` | The parts                                                                      |

**Component tokens**: `--ui-avatar-size` (defaults to the current control
height; `sizes` and `class` set it).

## Configuration

- `defaults.Avatar` — default props.
- Labels: none. Icons: none.

## Usage sketches

```svelte
<Avatar name="Jonas Dahl" src={user.photoUrl} />

<Avatar name="Nordlys ApS" variant="square" size="lg" />

<!-- The name is right next to it: decorative -->
<span class="flex items-center gap-2">
  <Avatar name={user.name} src={user.photoUrl} size="sm" aria-hidden="true" />
  {user.name}
</span>

<!-- Nobody assigned -->
<Avatar icon={UserIcon} aria-label="Unassigned" />
```

## Decisions

- **`name`, not `alt`.** One prop gives the accessible name and the
  initials, so the two cannot disagree.
- **`name` here is a person's or entity's name, not a form field name.**
  This is a recorded exception to the shared vocabulary, where `name` is
  the form field name. An avatar is never a form control, so the two
  cannot meet, and `name` is what everyone will reach for.
- **`aria-hidden="true"` makes it decorative**, the same switch as
  [`Spinner`](./spinner.md#decisions). Most avatars sit next to the name.
- **The fallback is always rendered under the picture.** It removes the
  flash between "no image yet" and "image", and needs no loading state in
  script for the first paint.
- **Initials are derived, with an override.** Derivation covers most
  names; `initials` covers the ones it gets wrong.
- **Neutral fallback color.** A color hashed from the name is decoration
  that fights the tones (see AV1).
- **No `AvatarGroup` in 1.x.** Overlapping stacks with an overflow count
  are a separate component with their own truncation rules.
- **No default person icon.** The config's icon table has none, and an
  empty tinted shape reads as "nobody" well enough; a project that wants a
  silhouette passes `icon`.
- **`size` follows density**, unlike `Badge`: an avatar usually stands in a
  row of controls.

## Acceptance checklist

- [ ] Shows the picture when it loads; the initials until then and when it
      fails; the icon when there is no name; an empty shape otherwise.
- [ ] No broken-image icon in any state, including a failure before
      hydration.
- [ ] Initials: first and last word, one letter for one word, correct for
      accented and non-Latin names; `initials` overrides.
- [ ] `role="img"` with the name; the name is read once.
- [ ] `aria-hidden="true"`: no role, no label.
- [ ] Development warning without any name.
- [ ] `sm`, `md`, `lg` match control heights; follows density without
      `size`; a size utility on `class` works.
- [ ] `circle` and `square` variants; visible border in forced-colors
      mode.
- [ ] Rest props and attachments reach the root; `ref` is the root.

## Open questions

| #   | Question                                                                      | Leaning                                                                                              |
| --- | ----------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| AV1 | Should the fallback color be derived from the name, so people are told apart? | Not in 1.x. If added, as a small fixed set of tone-like token pairs, not hashes into arbitrary hues. |
| AV2 | Is an `AvatarGroup` (overlapping stack with "+3") needed?                     | Later, when a screen needs it.                                                                       |
