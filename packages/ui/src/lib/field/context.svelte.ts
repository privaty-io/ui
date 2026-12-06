import { getContext, setContext } from "svelte";
import { getUiConfig } from "../config/context.svelte.js";
import type { LabelPlacement, Size } from "../types.js";

export type FieldMarker = "required" | "optional" | "none";

/** What a container sets for every field inside it. A key left out passes nothing. */
export interface FieldContext {
  /** Disables every field inside. A field cannot undo it. */
  disabled?: boolean;
  /** `"busy"`: for the moment only. The fields take no edits and look as they did. */
  readonly?: boolean | "busy";
  size?: Size;
  labelPlacement?: LabelPlacement;
  /** Which fields get a visible marker. */
  marker?: FieldMarker;
}

/** What `getFieldContext` returns: every value settled, apart from a size nothing has set. */
export interface FieldContextValues {
  disabled: boolean;
  /** The fields take no edits, by design or for the moment. */
  readonly: boolean;
  /** …for the moment only: they look as they did. */
  busy: boolean;
  /** Undefined where no container sets one: the density decides. */
  size: Size | undefined;
  labelPlacement: LabelPlacement;
  marker: FieldMarker;
}

const contextKey = Symbol("privaty-ui.field");

type Lock = FieldContext["readonly"];

/**
 * What locks a field, of its own value and the one around it. Its own counts, `false` too.
 * Only `"busy"` does not undo a `true` around it: what is read-only by design looks so while
 * its form is being sent as well.
 */
export function lockOf(own: Lock, around: Lock): Lock {
  return own === "busy" && around === true ? true : (own ?? around);
}

type ReadContext = () => FieldContext;

function merge(around: FieldContext, own: FieldContext): FieldContext {
  return {
    // Sticky, as on a native fieldset: an inner container cannot enable what an outer one disabled.
    disabled: around.disabled === true || own.disabled === true ? true : undefined,
    readonly: lockOf(own.readonly, around.readonly),
    size: own.size ?? around.size,
    labelPlacement: own.labelPlacement ?? around.labelPlacement,
    marker: own.marker ?? around.marker,
  };
}

/**
 * Sets ambient values for every form control and `Field` in the calling component's subtree, as
 * `Fieldset` does. For a container that is not a named group: a form, a table's editing row.
 * Call it while the component initializes.
 *
 * Calls nest: a key left out falls through to the context around it. Pass a function to have
 * the fields follow the state it reads.
 */
export function setFieldContext(values: FieldContext | (() => FieldContext)): void {
  const around = getContext<ReadContext | undefined>(contextKey);
  const merged = $derived(
    merge(around?.() ?? {}, typeof values === "function" ? values() : values),
  );
  setContext<ReadContext>(contextKey, () => merged);
}

/**
 * For the library's controls: what the containers around the calling component set, with nothing
 * filled in. Call it while the component initializes, and call what it returns where a value is
 * resolved.
 */
export function readFieldContext(): ReadContext {
  return getContext<ReadContext | undefined>(contextKey) ?? (() => ({}));
}

/**
 * The ambient field values in effect for the calling component, with config applied. For a
 * container that acts on them itself: a table that marks required columns in its header reads
 * the marker policy here. Call it while the component initializes; reads stay reactive.
 */
export function getFieldContext(): FieldContextValues {
  const read = readFieldContext();
  const config = getUiConfig();
  return {
    get disabled() {
      return read().disabled ?? false;
    },
    get readonly() {
      return (read().readonly ?? false) !== false;
    },
    get busy() {
      return read().readonly === "busy";
    },
    get size() {
      return read().size;
    },
    get labelPlacement() {
      return read().labelPlacement ?? config.field.labelPlacement;
    },
    get marker() {
      return read().marker ?? config.field.marker;
    },
  };
}
