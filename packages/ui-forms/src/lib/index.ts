// Public module of `@privaty/ui-forms`. It imports nothing from any framework but Svelte: a form
// on a SvelteKit remote function is the entry `@privaty/ui-forms/sveltekit`.

export { mapProblemDetails } from "./backend/problem-details.js";
export type {
  FormBackend,
  FormBackendHooks,
  FormErrorMapper,
  FormIssue,
  FormSettings,
  FormSubmitOutcome,
  FormValidationScope,
  FormValueKind,
} from "./backend/types.js";
export type { FormConfig } from "./config.js";
export { attachmentOf } from "./controller/attachment.js";
export { FormController } from "./controller/controller.js";
export type { FormFieldValue, FormPath, FormPathOf, FormValueAt } from "./controller/path-types.js";
export type {
  DeepPartial,
  FormCheckedProps,
  FormControllerOptions,
  FormFieldProps,
  FormListWiringOptions,
  FormRangeProps,
  FormWiringOptions,
} from "./controller/types.js";
export { createForm, type FormOptions } from "./create-form.js";
export { default as FormError } from "./form-error/form-error.svelte";
export type { FormErrorArgs, FormErrorClasses, FormErrorProps } from "./form-error/types.js";
export { getForm } from "./form/context.js";
export { default as Form } from "./form/form.svelte";
export type { FormMarker, FormProps } from "./form/types.js";
export { default as HiddenInput } from "./hidden-input/hidden-input.svelte";
export type { HiddenInputProps } from "./hidden-input/types.js";
export { default as ResetButton } from "./reset-button/reset-button.svelte";
export type { ResetButtonProps } from "./reset-button/types.js";
export { default as SubmitButton } from "./submit-button/submit-button.svelte";
export type { SubmitButtonEnabledWhen, SubmitButtonProps } from "./submit-button/types.js";
