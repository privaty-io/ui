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
