import { on } from "svelte/events";

// Bringing a control back to its reset target when the form that owns it is reset.
//
// The browser resets an element itself, to its default, after the last listener has run and
// unless one of them cancelled the reset. So the target is put into that default first, and the
// control's value follows once it is known that the reset happened.

// Runs `apply` once the reset has taken place, and not at all when a listener cancelled it. A
// reset from script is over by the next microtask. One the user started is not: a microtask
// runs between two listeners, while the event is still on its way, before a later one has had
// its chance to cancel.
function afterReset(event: Event, apply: () => void): void {
  const settle = (): void => {
    if (!event.defaultPrevented) apply();
  };
  queueMicrotask(() => {
    if (event.eventPhase === Event.NONE) settle();
    else setTimeout(settle);
  });
}

// Capturing, so that a listener that stops the event cannot keep it from here.
function onReset(handle: (event: Event) => void): void {
  $effect(() => on(document, "reset", handle, { capture: true }));
}

interface FormResetOptions {
  /** The element of the control that belongs to the form: the input, or its hidden input. */
  element: () => HTMLInputElement | HTMLTextAreaElement | null;
  /** The reset target, as the string that element holds. */
  target: () => string;
  /** Writes the reset target to the control's value. It must not fire a change callback. */
  apply: () => void;
}

/** For a control that holds text. Call it while the component initializes. */
export function handleFormReset(options: FormResetOptions): void {
  onReset((event) => {
    const element = options.element();
    if (!element || element.form !== event.target) return;
    // An element that was never written to shows its default value, and would change now.
    const shown = element.value;
    element.defaultValue = options.target();
    element.value = shown;
    afterReset(event, options.apply);
  });
}

/** The form a group belongs to: the one its `form` names, or else the one it stands in. */
export function owningForm(root: Element | null, form: string | undefined): Element | null {
  if (form === undefined) return root?.closest("form") ?? null;
  return document.querySelector(`form[id="${CSS.escape(form)}"]`);
}

function submits(element: Element): element is HTMLButtonElement | HTMLInputElement {
  if (element instanceof HTMLButtonElement) return element.type === "submit";
  return (
    element instanceof HTMLInputElement && (element.type === "submit" || element.type === "image")
  );
}

/**
 * What `Enter` in a native text input does to its form, for a control that is none: the form is
 * submitted through its default button, the first submit button that belongs to it, and not at
 * all while that button is disabled. A form without one is submitted as it is.
 */
export function submitImplicitly(form: HTMLFormElement): void {
  const button = [...form.elements].find((element) => submits(element));
  if (button === undefined) form.requestSubmit();
  else if (!button.disabled) form.requestSubmit(button);
}

interface ChoiceResetOptions {
  /**
   * Every checkbox or radio of the control that a form owns, with whether the reset target has
   * it checked. The browser resets those itself.
   */
  inputs?: () => Iterable<[HTMLInputElement, boolean]>;
  /**
   * For a group: the form it belongs to. A group may have no option to go by, and its inputs
   * may belong to no form.
   */
  owner?: () => Element | null | undefined;
  /** Writes the reset target to the control's value. It must not fire a change callback. */
  apply: () => void;
}

/**
 * For a control made of checkboxes or radios: one, or a group of them. Call it while the
 * component initializes.
 */
export function handleChoiceReset(options: ChoiceResetOptions): void {
  onReset((event) => {
    let owned = options.owner?.() === event.target;
    for (const [input, checked] of options.inputs?.() ?? []) {
      if (input.form !== event.target) continue;
      owned = true;
      const shown = input.checked;
      input.defaultChecked = checked;
      input.checked = shown;
    }
    if (owned) afterReset(event, options.apply);
  });
}
