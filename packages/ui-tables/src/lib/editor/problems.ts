interface Given {
  creatable: boolean | undefined;
  editable: boolean | undefined;
  /** Whether each is there is all that is asked. */
  oncreate: unknown;
  onupdate: unknown;
  editorForm: unknown;
  editorSchema: unknown;
}

/**
 * What is wrong with the editing props of a table, for a warning in development: each with
 * what it is about.
 */
export function editorProblems(given: Given): [about: string, message: string][] {
  const { creatable, editable, oncreate, onupdate, editorForm, editorSchema } = given;
  const problems: [string, string][] = [];
  if (creatable === true && oncreate === undefined && editorForm === undefined) {
    problems.push([
      "creatable",
      "`creatable` needs a way to save: `oncreate`, or `editorForm`. No row can be created.",
    ]);
  }
  if (editable === true && onupdate === undefined && editorForm === undefined) {
    problems.push([
      "editable",
      "`editable` needs a way to save: `onupdate`, or `editorForm`. No row can be edited.",
    ]);
  }
  if (editorForm !== undefined && (oncreate !== undefined || onupdate !== undefined)) {
    problems.push([
      "editorForm",
      "`editorForm` saves with its own form. `oncreate` and `onupdate` are not called.",
    ]);
  }
  if (editorForm !== undefined && editorSchema !== undefined) {
    problems.push([
      "editorSchema",
      "`editorSchema` is for `oncreate` and `onupdate`. A form from `editorForm` has its own.",
    ]);
  }
  return problems;
}
