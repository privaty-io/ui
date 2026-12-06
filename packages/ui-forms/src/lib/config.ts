import type { UiConfig } from "@privaty/ui";
import type { RecipeOverride } from "@privaty/ui/recipes";
import { mapProblemDetails } from "./backend/problem-details.js";
import type { FormErrorMapper, FormIssue, FormSettings } from "./backend/types.js";
import type { FormErrorProps } from "./form-error/types.js";
import type { FormProps } from "./form/types.js";
import type { ResetButtonProps } from "./reset-button/types.js";
import type { SubmitButtonProps } from "./submit-button/types.js";
import type { formErrorRecipe, formRecipe } from "./theme/recipes.js";

/** The settings of every form under a config: how issues are worded, and how they are read. */
export interface FormConfig {
  /** The one place to translate or rewrite a message, a schema's or a server's. */
  resolveMessage?: (issue: FormIssue) => string;
  /** How a rejected `submit` of `createForm` is read as issues. Default: `mapProblemDetails`. */
  mapError?: FormErrorMapper;
}

// A group of labels is optional here: core's defaults hold none of this package's strings, and
// a component reads its own default where the config says nothing.
declare module "@privaty/ui" {
  interface UiConfig {
    form?: FormConfig;
  }
  interface UiLabels {
    submitButton?: {
      /** The label of a `SubmitButton` that is given none. Default "Submit". */
      label: string;
    };
    resetButton?: {
      /** The label of a `ResetButton` that is given none. Default "Reset". */
      label: string;
    };
    formError?: {
      /** What `FormError` says of a submission that failed for a reason that is not about the data. */
      general: string;
    };
  }
  interface UiDefaults {
    Form?: Pick<FormProps, "marker" | "validationDebounce" | "resetOnSuccess" | "focusOnError">;
    SubmitButton?: Pick<SubmitButtonProps, "enabledWhen" | "variant" | "size">;
    ResetButton?: Pick<ResetButtonProps, "variant" | "size">;
    FormError?: Pick<FormErrorProps, "variant">;
  }
  interface UiRecipes {
    form?: RecipeOverride<typeof formRecipe>;
    formError?: RecipeOverride<typeof formErrorRecipe>;
  }
}

/** The form settings of a config, with what holds where it sets none. Read when they are used. */
export function formSettings(config: UiConfig): FormSettings {
  return {
    resolveMessage: (issue) => config.form?.resolveMessage?.(issue) ?? issue.message,
    mapError: (error) => (config.form?.mapError ?? mapProblemDetails)(error),
  };
}
