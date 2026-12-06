import type { FormValueKind } from "../backend/types.js";

/** What the controller keeps of one path that a control is wired to. */
export class WiredField {
  readonly path: string;
  readonly kind: FormValueKind;
  /** The gate: its messages show. */
  touched = $state(false);
  /** How many controls with these props are in the document. */
  mounts = $state(0);
  /** Whether a control ever said where it is. One wired by hand never does. */
  attached = $state(false);
  /** The target element of the control, which takes the focus. */
  element: HTMLElement | null = null;
  /** The backend's name for the field, once it was asked for. */
  name: string | undefined;
  /** The messages last handed out, to hand the same list out while they are the same. */
  shown: readonly string[] = [];

  constructor(path: string, kind: FormValueKind) {
    this.path = path;
    this.kind = kind;
  }

  /** A field that never said where it is counts as mounted for as long as its form is. */
  get mounted(): boolean {
    return this.attached ? this.mounts > 0 : true;
  }
}
