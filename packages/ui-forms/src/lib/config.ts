import type { UiConfig } from "@privaty/ui";
import { mapProblemDetails } from "./backend/problem-details.js";
import type { FormErrorMapper, FormIssue, FormSettings } from "./backend/types.js";

/** The settings of every form under a config: how issues are worded, and how they are read. */
export interface FormConfig {
  /** The one place to translate or rewrite a message, a schema's or a server's. */
  resolveMessage?: (issue: FormIssue) => string;
  /** How a rejected `submit` of `createForm` is read as issues. Default: `mapProblemDetails`. */
  mapError?: FormErrorMapper;
}

declare module "@privaty/ui" {
  interface UiConfig {
    form?: FormConfig;
  }
}

/** The form settings of a config, with what holds where it sets none. Read when they are used. */
export function formSettings(config: UiConfig): FormSettings {
  return {
    resolveMessage: (issue) => config.form?.resolveMessage?.(issue) ?? issue.message,
    mapError: (error) => (config.form?.mapError ?? mapProblemDetails)(error),
  };
}
