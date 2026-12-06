/// <reference types="@sveltejs/kit" preserve="true" />
import type { StandardSchemaV1 } from "@standard-schema/spec";
// SvelteKit declares the types of a remote form with the module that makes one.
import type { RemoteForm, RemoteFormInput } from "$app/server";

/** What a submit event hands the callback of `enhance`: the form, with the data of that event. */
export interface RemoteSubmission {
  submit(): Promise<boolean>;
}

/**
 * What the backend uses of a remote form. SvelteKit's own type stays at the door, in
 * `remoteForm`: its fields are typed by the form's input, and the backend goes by path.
 */
export interface RemoteLike<Output> {
  readonly action: string;
  readonly element: HTMLFormElement | null;
  readonly result: Output | undefined;
  readonly fields: unknown;
  preflight(schema: StandardSchemaV1<unknown, unknown>): unknown;
  validate(options?: { all?: boolean; preflightOnly?: boolean }): Promise<void>;
  enhance(callback: (form: RemoteSubmission) => void | Promise<void>): object;
}

/**
 * A remote form, or one of its keyed instances (`form.for(key)`). Written as the two types
 * SvelteKit gives them: the form's input and output are read off either.
 */
export type RemoteFormLike<Input extends RemoteFormInput, Output> =
  | RemoteForm<Input, Output>
  | Omit<RemoteForm<Input, Output>, "for">;

export interface RemoteFormOptions<Input> {
  /** Rules checked in the browser on every edit, with no request: the form's preflight. */
  schema?: StandardSchemaV1<Input, unknown>;
  /** The starting value of each field, by path. A field without one starts empty. */
  initialValues?: Partial<Input>;
  /** The id of the form's element. Default: made of the remote form's own identity. */
  id?: string;
}
