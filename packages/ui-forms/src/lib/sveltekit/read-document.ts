import type { FormValueKind } from "../backend/types.js";

export interface Named {
  path: string;
  kind: FormValueKind;
}

function texts(data: FormData, name: string): string[] {
  return data.getAll(name).filter((entry) => typeof entry === "string");
}

function toNumber(text: string): number | null | undefined {
  if (text === "") return null;
  const value = Number(text);
  return Number.isNaN(value) ? undefined : value;
}

function valueOf(
  form: HTMLFormElement,
  data: FormData,
  name: string,
  kind: FormValueKind,
): unknown {
  if (kind === "boolean") {
    // A box that is not checked is not in the data, and neither is one that is not there.
    const box = [...form.elements].find(
      (control) => control instanceof HTMLInputElement && control.name === name,
    );
    return box instanceof HTMLInputElement ? box.checked : undefined;
  }
  const entries = texts(data, name);
  const first = entries.at(0);
  if (first === undefined) return undefined;
  if (kind === "string") return first;
  if (kind === "number") return toNumber(first);
  if (kind === "string-list") return entries;
  return entries.map((entry) => toNumber(entry)).filter((entry) => typeof entry === "number");
}

/**
 * What the document holds for the fields that were named, by path: what a submit would send
 * now. A field with no control in the form is left out.
 */
export function readDocument(
  form: HTMLFormElement,
  names: ReadonlyMap<string, Named>,
): Record<string, unknown> {
  const data = new FormData(form);
  const held: Record<string, unknown> = {};
  for (const [name, { path, kind }] of names) {
    const value = valueOf(form, data, name, kind);
    if (value !== undefined) held[path] = value;
  }
  return held;
}
