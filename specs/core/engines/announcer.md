# Announcer engine

Status: Built (2026-12-04) · Tier 1.0 · Phase 1 (the regions and `announce`) and 2
(field errors) · v0: new · added after the accessibility review of the
specs

Makes "announced politely" true. Wherever a spec says a component announces
something (an error that appears, a result count, a loading state, a
toast), the text goes through this engine. No component creates a live
region of its own.

Public from this engine: `announce`. The rest is internal.

## Why it exists

A live region is only reliable when it is already in the page before its
text changes. A region that is mounted together with its message (an error
element that appears with the error, a status element rendered with the
toast) is announced by some browser and screen-reader pairs and silently
dropped by others. The first draft of the specs relied on that pattern in a
dozen places.

## How it works

- Two visually hidden regions exist for the lifetime of the page: one
  polite (`role="status"`), one assertive (`role="alert"`).
- They are created in the browser when the first library component
  mounts, so they exist long before any message. They are not part of
  server-rendered markup.
- To announce, the engine adds the message to the matching region as an
  element of its own, at once. Only what is added is read
  (`aria-atomic="false"`, `aria-relevant="additions"`), so the same text
  sent twice is announced twice.
- A message sent while the regions are newer than 150 ms is held until
  they are that old: a region is only reliable once it has been in the
  page for a moment.
- A message is taken out of its region seven seconds after it was added,
  so a screen-reader user browsing the page later does not find stale
  text.
- The engine knows when the page's first render is over. A component that
  announces itself when it appears (an [`Alert`](../components/alert.md))
  stays quiet before that: what is there when the page loads is read where
  it stands.
- While a modal layer is open, the regions stay audible: they are subject
  to the same rule as notices in [layers](layers.md#the-top-layer), since
  content outside a modal is hidden from assistive technology.

## API

```ts
function announce(message: string, options?: { politeness?: "polite" | "assertive" }): void;
```

- Default politeness is `polite`.
- Does nothing on the server.
- Projects may call it for their own status messages ("Saved").

## Rules for components

| Situation                                               | Politeness                       | What is announced                                                                                                    |
| ------------------------------------------------------- | -------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| A field's error appears or changes                      | polite                           | The field's label and the error: "Email: Enter a valid address".                                                     |
| A result count after filtering                          | polite                           | The count label, after typing pauses.                                                                                |
| A control enters a loading state the user is waiting on | polite                           | The loading label, once the spinner delay has passed. Nothing if it finishes sooner.                                 |
| A value the control changed by itself                   | polite                           | What it became: a day lowered to the month's last day, text restored on blur, a switch reverted after a failed save. |
| A refusal (a duplicate tag, a file that is too large)   | polite                           | The reason, from config labels.                                                                                      |
| A toast                                                 | polite; assertive for `critical` | Its title and description, not its buttons.                                                                          |
| A failure the user must act on now                      | assertive                        | Reserved for this ([conventions §12](../../conventions.md#12-accessibility-baseline)).                               |

- The visible element (the error text under a field, the toast) stays
  linked to its control with `aria-describedby` where that applies, so the
  text is also read when the user focuses the control later. The
  announcement covers the moment it appears.
- A component must not also put a live-region role on the visible element;
  that would announce twice.
- `aria-busy` is never set on an element that contains text the user needs
  to hear, because busy content is held back by some screen readers.
- Announcements are text from config labels or from the consumer. The
  engine composes at most "label: message".

## To verify when building

- That text set in a pre-existing region is announced in NVDA with
  Firefox, JAWS with Chrome, VoiceOver with Safari on macOS and iOS, and
  TalkBack with Chrome.
- Where the regions must live to stay audible while a native modal dialog
  is open (inside the topmost modal, or modality implemented so that the
  regions are exempt). Same question as for the toast region.
- The clearing delay that avoids both stale text and cut-off speech.

## Decisions

- **One announcer, not a region per component.** It is the only setup that
  announces consistently, and it gives one place to test.
- **Field errors are announced with the field's label.** An error heard on
  its own ("Required") does not say which field it belongs to.
- **Public `announce`.** Projects have the same need and would otherwise
  build a second region next to the library's.
- **Not server-rendered.** A region in server markup would be empty anyway,
  and creating it on the client keeps the page markup free of library
  furniture.

Corrections made while building (D30):

- **Built in phase 1, ahead of the field engine.** `Button`, `Spinner` and
  `Alert` announce, and they are phase 1 components. Announcing field errors
  stays in phase 2.
- **A message is in the page at once.** The first version of the engine
  added every message on a timer, which let a message arrive after what sent
  it was gone. Only a message sent to regions that are still new waits.
- **Each message is an element of its own**, taken out after seven seconds.
  Replacing the text of the region could not announce the same text twice.
- **When the first render is over is the engine's to know**, for the
  components that announce their own arrival.

## Acceptance checklist

- [x] The two regions exist before any message is sent and are never
      removed.
- [x] Every "announced" statement in the component specs is implemented
      through this engine; no component renders its own live region. (The
      two regions of this engine are the only elements with `aria-live` in
      the library, now that tier 1.0 is built. Each statement is an item of
      its component's own checklist.)
- [x] A field error is announced with its label when it appears and when its
      text changes, and not again while unchanged.
- [ ] Polite messages do not interrupt; assertive ones do. (The regions
      carry the `status` and `alert` roles. Not yet heard with a screen
      reader.)
- [x] Announcements are heard while a `Dialog`, `Drawer` or `Sheet` is open.
      (The regions are marked `data-layer-exempt`, and are left out of the
      inert page as the `Toaster` is: tested with a toast raised over an
      open `Dialog`. Heard with a screen reader is the last item.)
- [x] Stale text is cleared.
- [x] `announce` is a no-op on the server.
- [ ] Verified with the screen readers listed above. (Not yet.)

## Open questions

None.
