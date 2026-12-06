import type { HTMLFormAttributes } from "svelte/elements";

/**
 * What a field holds, as far as a backend needs to know. A list names the type of its entries:
 * form data is strings, and only the kind says what they are read back as.
 */
export type FormValueKind = "string" | "number" | "boolean" | "string-list" | "number-list";

/** One problem with the data. */
export interface FormIssue {
  /**
   * The field it belongs to, as a dotted path (`"address.street"`, `"months.0.value"`).
   * `null`: it belongs to the form as a whole.
   */
  path: string | null;
  message: string;
}

/** `client`: only what the browser can judge. `full`: those rules first, then the server's. */
export type FormValidationScope = "client" | "full";

export type FormSubmitOutcome<Result> =
  | { status: "success"; result: Result | undefined }
  /**
   * The server judged the data invalid, and its issues are in the issue set. `cause` is what a
   * page is told when the form that sent the data is gone by then.
   */
  | { status: "rejected"; cause: unknown };

/** The issues an error describes, or `null` when the error is not about the data that was sent. */
export type FormErrorMapper = (error: unknown) => readonly FormIssue[] | null;

/** The `form` key of the config. */
export interface FormSettings {
  /** The text shown for an issue. The one place to translate a message, or to rewrite it. */
  resolveMessage: (issue: FormIssue) => string;
  /** How a rejected `submit` of a form made with `createForm` is read as issues. */
  mapError: FormErrorMapper;
}

export interface FormBackendHooks {
  /** Hands the controller a submit the backend is ready to send. */
  onsubmit: () => void | Promise<void>;
}

/**
 * The boundary to whatever validates and submits a form. `createForm` and `remoteForm` each
 * bring one. A backend of your own goes to `new FormController(backend, options)`.
 */
export interface FormBackend<Values, Result = unknown> {
  /** Rules run in the browser: a schema was given. */
  readonly clientValidation: boolean;
  /** The server can be asked to validate without a submit. */
  readonly serverValidation: boolean;
  /** Issues the server produced stay in the issue set after a `client` validation. */
  readonly keepsServerIssues: boolean;
  /** The browser alone can submit the `<form>`: it has an action a server handles. */
  readonly submitsNatively: boolean;

  /**
   * Attributes for the `<form>`. They cancel the native submit, or leave it to a framework that
   * does, and call `onsubmit` for an attempt that is to be sent. A backend may drop an attempt
   * its own rules refuse before that; the controller checks the attempt either way.
   */
  formAttributes(hooks: FormBackendHooks): HTMLFormAttributes;

  /** The `name` a field's control carries. The same string for the same path and kind. */
  fieldName(path: string, kind: FormValueKind): string;

  /** A field's value changed, for a backend that keeps a copy. Never starts a validation. */
  setValue(path: string, kind: FormValueKind, value: unknown): void;

  /**
   * Validates, and resolves when the issue set and `clientValid` are up to date. Calls settle in
   * the order they were made. `values` is what the controller holds; a backend that sends the
   * document judges the document.
   */
  validate(scope: FormValidationScope, values: Values): Promise<void>;

  /** Every current issue, the browser's and the server's together. Reactive. */
  issues(): readonly FormIssue[];

  /**
   * The rules that run in the browser found nothing wrong at the last validation. `true` without
   * such rules, and never made `false` by an issue the server produced. Reactive.
   */
  readonly clientValid: boolean;

  /**
   * Removes the server's issues at this path and under it (`tags` and `tags.2`). Called when the
   * user changes that field, on a backend without server validation.
   */
  dismissServerIssues(path: string): void;

  /**
   * Sends the form. Throws when the submission failed for a reason that is not about the data.
   * An answer that arrives after `reset()` is still returned, and changes nothing here.
   */
  submit(values: Values): Promise<FormSubmitOutcome<Result>>;

  /** Clears the issue set and lets go of a submission that is still on its way. */
  reset(): void;

  /** A `Form` renders the controller, with the settings of the config in effect there. */
  connect?(settings: FormSettings): void;

  /**
   * For a backend that sends the document: what the document holds for the wired fields, by
   * path, in their own types. Read once when the form goes live.
   */
  readInput?(form: HTMLFormElement): Record<string, unknown>;
}
