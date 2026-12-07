import { describe, expect, it } from "vitest";
import { editorProblems } from "./problems.js";

// What a table warns of in development when its editing props do not fit each other.

type Given = Parameters<typeof editorProblems>[0];

const none: Given = {
  creatable: undefined,
  editable: undefined,
  oncreate: undefined,
  onupdate: undefined,
  editorForm: undefined,
  editorSchema: undefined,
};
function given(): void {
  // Only whether a prop is there is asked.
}
const about = (props: Partial<Given>): string[] =>
  editorProblems({ ...none, ...props }).map(([what]) => what);

describe("the editing props of a table", () => {
  it.for([
    ["nothing about editing", {}],
    ["functions to save with", { oncreate: given, onupdate: given, editorSchema: {} }],
    ["a form to save with", { editorForm: given, creatable: true, editable: true }],
    ["editing switched off", { creatable: false, editable: false }],
  ] as const)("are fine with %s", ([, props]) => {
    expect(about(props)).toEqual([]);
  });

  it.for([
    ["`creatable` with no way to save", { creatable: true, onupdate: given }, ["creatable"]],
    ["`editable` with no way to save", { editable: true, oncreate: given }, ["editable"]],
    ["both ways to save", { editorForm: given, oncreate: given }, ["editorForm"]],
    [
      "rules beside a form that has its own",
      { editorForm: given, editorSchema: {} },
      ["editorSchema"],
    ],
  ] as const)("are warned of: %s", ([, props, expected]) => {
    expect(about(props)).toEqual(expected);
  });
});
