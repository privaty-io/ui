import { DEV } from "esm-env";
import { untrack } from "svelte";
import { createAttachmentKey, type Attachment } from "svelte/attachments";
import type { DateRange } from "@privaty/ui";
import type { FormCore, Shown } from "./core.svelte.js";
import type {
  FormCheckedProps,
  FormFieldProps,
  FormRangeProps,
  FormWiringOptions,
} from "./types.js";
import { readAt } from "./values.js";
import type { WiredField } from "./wired-field.svelte.js";

/** The options of the latest call for a path: a callback written inline is new every time. */
export interface Latest<Value> {
  options: FormWiringOptions<Value> | undefined;
}

// Tells the form when the control is in the document, and which element takes the focus.
function presence(fields: readonly WiredField[]): Attachment<HTMLElement> {
  return (element) => {
    untrack(() => {
      for (const field of fields) {
        field.attached = true;
        field.mounts += 1;
        field.element ??= element;
        if (DEV && field.mounts > 1) {
          console.warn(`Form: "${field.path}" is wired to two controls. The first holds.`);
        }
      }
    });
    return () => {
      untrack(() => {
        for (const field of fields) {
          field.mounts -= 1;
          if (field.element === element) field.element = null;
          // A field that left the page shows nothing when it comes back.
          if (field.mounts === 0) field.touched = false;
        }
      });
    };
  };
}

export function valueProps<Values, Result, Value, Reported>(
  core: FormCore<Values, Result>,
  field: WiredField,
  latest: Latest<Reported>,
): FormFieldProps<Value, Reported> {
  // A value that is not there is `undefined` to a control: a text input takes no `null`.
  const at = (root: unknown): Value | undefined =>
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- the path's type says what the field holds
    (readAt(root, field.path) ?? undefined) as Value | undefined;
  return {
    get name(): string {
      return core.nameOf(field);
    },
    get value(): Value | undefined {
      return at(core.store);
    },
    get defaultValue(): Value | undefined {
      return at(core.baseline);
    },
    get error(): readonly string[] {
      return core.messages([field], field);
    },
    get readonly(): "busy" | undefined {
      return core.locked ? "busy" : undefined;
    },
    form: core.id,
    onvaluechange: (value, detail) => {
      core.edit([[field.path, value]]);
      latest.options?.onvaluechange?.(value, detail);
    },
    onvaluecommit: (value, detail) => {
      void core.committed([field]).then(() => latest.options?.onvaluecommit?.(value, detail));
    },
    [createAttachmentKey()]: presence([field]),
  };
}

export function checkedProps<Values, Result>(
  core: FormCore<Values, Result>,
  field: WiredField,
  latest: Latest<boolean>,
): FormCheckedProps {
  return {
    get name(): string {
      return core.nameOf(field);
    },
    get checked(): boolean {
      return readAt(core.store, field.path) === true;
    },
    get defaultChecked(): boolean {
      return readAt(core.baseline, field.path) === true;
    },
    get error(): readonly string[] {
      return core.messages([field], field);
    },
    get readonly(): "busy" | undefined {
      return core.locked ? "busy" : undefined;
    },
    form: core.id,
    oncheckedchange: (checked, detail) => {
      core.edit([[field.path, checked]]);
      latest.options?.onvaluechange?.(checked, detail);
    },
    onvaluecommit: (checked, detail) => {
      void core.committed([field]).then(() => latest.options?.onvaluecommit?.(checked, detail));
    },
    [createAttachmentKey()]: presence([field]),
  };
}

function end(root: unknown, path: string): string | null {
  const value = readAt(root, path);
  return typeof value === "string" && value !== "" ? value : null;
}

// The same object while both ends are what they were: a control takes a new one for a change.
function kept(read: () => DateRange): () => DateRange {
  let last: DateRange = { start: null, end: null };
  return () => {
    const next = read();
    if (next.start !== last.start || next.end !== last.end) last = next;
    return last;
  };
}

/** A range is two paths and one control: one field to the user, start first. */
export function rangeProps<Values, Result>(
  core: FormCore<Values, Result>,
  fields: readonly [start: WiredField, end: WiredField],
  latest: Latest<DateRange>,
): FormRangeProps {
  const [start, finish] = fields;
  const rangeIn = (root: () => unknown): (() => DateRange) =>
    kept(() => ({ start: end(root(), start.path), end: end(root(), finish.path) }));
  const [value, defaultValue] = [rangeIn(() => core.store), rangeIn(() => core.baseline)];
  const memo: Shown = { shown: [] };
  return {
    get startName(): string {
      return core.nameOf(start);
    },
    get endName(): string {
      return core.nameOf(finish);
    },
    get value(): DateRange {
      return value();
    },
    get defaultValue(): DateRange {
      return defaultValue();
    },
    get error(): readonly string[] {
      return core.messages(fields, memo);
    },
    get readonly(): "busy" | undefined {
      return core.locked ? "busy" : undefined;
    },
    form: core.id,
    onvaluechange: (range, detail) => {
      core.edit([
        [start.path, range.start],
        [finish.path, range.end],
      ]);
      latest.options?.onvaluechange?.(range, detail);
    },
    onvaluecommit: (range, detail) => {
      void core.committed(fields).then(() => latest.options?.onvaluecommit?.(range, detail));
    },
    [createAttachmentKey()]: presence(fields),
  };
}
