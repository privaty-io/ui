import CodeInput from "./code-input.fixture.svelte";
import { loose, typed } from "./gestures.fixture.js";
import type { Wired } from "./sheet.fixture.js";

/** The props of the control. Written out: the type-aware lint cannot read them off a component. */
export interface CodeInputProps {
  label: string;
  value?: string;
  name?: string;
  form?: string;
  error?: readonly string[];
  readonly?: boolean | "busy";
  onvaluechange?: (value: string) => void;
  onvaluecommit?: (value: string) => void;
  /** Everything else goes to the input: the attachment of the wiring among it. */
  [key: string | symbol]: unknown;
}

/** A control of a project's own, wired as one of core's is: by spread, with nothing else. */
export const codeInput: Wired = {
  id: "a control built on Field",
  component: loose(CodeInput),
  wire: (form, heard) => form.field("text", heard),
  start: { text: "Ada" },
  next: { text: "Grace" },
  third: { text: "Edsger" },
  edit: typed('[data-test="code"]', "Grace"),
};
