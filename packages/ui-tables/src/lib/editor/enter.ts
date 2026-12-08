// Where the focus goes as an editor opens: its first control.

const stops = "input:not([type=hidden]), select, textarea, button, [tabindex]:not([tabindex='-1'])";

/** Focuses the first control in the row of an editor, given the row's form. */
export function enter(form: HTMLFormElement): void {
  const cell = form.closest("tr")?.querySelector<HTMLElement>(":scope > [data-editor]");
  if (!cell) return;
  // A field of core says which of its elements takes the focus: the one with the field's id.
  const id = cell.querySelector<HTMLElement>("[data-field]")?.dataset.field;
  const named =
    id === undefined ? null : cell.querySelector<HTMLElement>(`[id="${CSS.escape(id)}"]`);
  (named ?? cell.querySelector<HTMLElement>(stops))?.focus();
}
