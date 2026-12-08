import type { FormController, FormFieldProps, FormListWiringOptions } from "@privaty/ui-forms";
import type { EditorField } from "./plan.js";
import type { ColumnWiredProps, ColumnWiring } from "./types.js";

type Texts = FormListWiringOptions<string, "string">;
type Numbers = FormListWiringOptions<number, "number"> & { of: "number" };
interface Placement {
  labelPlacement: "hidden" | undefined;
}

export interface WiringOptions {
  form: FormController;
  field: EditorField;
  /** The column's label and `required`, read where a control asks. */
  column: { readonly label: string; readonly required: boolean };
  /** The editor labels of the table are hidden. */
  hidden: () => boolean;
  /** A method that does not fit the column was called. */
  misused: (method: "range" | "other") => void;
}

interface Wrappers {
  named: <Props extends object>(wired: Props) => Props & ColumnWiredProps;
  placed: <Props extends object>(wired: Props) => Props & ColumnWiredProps & Placement;
  props: ColumnWiredProps;
}

/**
 * What adds the column's label and `required` to what the form hands a control. Each is made
 * once and has getters for members, as the forms wiring has: a spread reads every member on
 * every render, and an attachment that is a new function is attached again.
 */
function wrappers({ column, hidden }: Pick<WiringOptions, "column" | "hidden">): Wrappers {
  const made = new WeakMap<object, object>();
  const own: PropertyDescriptorMap = {
    label: { enumerable: true, get: () => column.label },
    required: { enumerable: true, get: () => column.required },
  };
  const placement: PropertyDescriptorMap = {
    labelPlacement: { enumerable: true, get: () => (hidden() ? "hidden" : undefined) },
  };
  function built(wired: object, more?: PropertyDescriptorMap): object {
    let whole = made.get(wired);
    if (whole === undefined) {
      whole = Object.defineProperties(
        {},
        { ...Object.getOwnPropertyDescriptors(wired), ...own, ...more },
      );
      made.set(wired, whole);
    }
    return whole;
  }
  return {
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- the members of `wired`, and those defined beside them
    named: <Props extends object>(wired: Props) => built(wired) as Props & ColumnWiredProps,
    placed: <Props extends object>(wired: Props) =>
      // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- as above, with the label's placement
      built(wired, placement) as Props & ColumnWiredProps & Placement,
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- built with getters, which the type does not show
    props: Object.defineProperties({}, own) as ColumnWiredProps,
  };
}

/** The wiring of one column in one editor: the form's, for the column's field. */
export function wiringOf(given: WiringOptions): ColumnWiring {
  const { form, field } = given;
  const { named, placed, props } = wrappers(given);

  // A range column has one control for two fields, and any other one for one.
  const single = (): void => {
    if (field.endName !== undefined) given.misused("other");
  };

  function list(options?: Texts): FormFieldProps<string[], string[]> & ColumnWiredProps;
  function list(options: Numbers): FormFieldProps<number[], number[]> & ColumnWiredProps;
  function list(options?: Texts | Numbers): object {
    single();
    return options?.of === "number"
      ? named(form.list(field.name, options))
      : named(form.list(field.name, options));
  }

  return {
    field(options) {
      single();
      return named(form.field(field.name, options));
    },
    number(options) {
      single();
      return named(form.number(field.name, options));
    },
    checked(options) {
      single();
      return placed(form.checked(field.name, options));
    },
    list,
    range(options) {
      if (field.endName === undefined) given.misused("range");
      return named(form.range(field.name, field.endName ?? field.name, options));
    },
    props,
  };
}
