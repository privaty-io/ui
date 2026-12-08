import { issue, type QueryIssue, type QueryPath } from "../issues.js";
import { isRecord, membersOf } from "../values.js";
import type { Compiled, CompiledField } from "./compile.js";
import { checkOperand } from "./operand.js";

interface Frame {
  readonly node: unknown;
  readonly path: QueryPath;
  readonly depth: number;
}

interface Walk {
  readonly compiled: Compiled;
  readonly issues: QueryIssue[];
  /** The nodes still to look at. A list, so that no depth of nesting costs any stack. */
  readonly pending: Frame[];
  conditions: number;
}

function checkCondition(walk: Walk, field: CompiledField, value: unknown, path: QueryPath): void {
  if (!isRecord(value)) {
    walk.issues.push(issue("not-an-object", path, "A condition is an object of operators."));
    return;
  }
  const members = membersOf(value);
  if (members.length === 0) {
    walk.issues.push(issue("empty", path, "The condition holds no operator."));
  }
  for (const [operator, operand] of members) {
    walk.conditions += 1;
    const shape = field.operators.get(operator);
    const place = [...path, operator];
    if (shape === undefined) {
      const why = "The field does not grant this operator.";
      walk.issues.push(issue("operator-not-granted", place, why));
    } else {
      const { compiled } = walk;
      walk.issues.push(
        ...checkOperand({ compiled, field, operator, shape, value: operand, path: place }),
      );
    }
  }
}

function checkGroup(walk: Walk, list: unknown, path: QueryPath, depth: number): void {
  if (!Array.isArray(list)) {
    walk.issues.push(issue("not-a-list", path, "A group is a list of nodes."));
    return;
  }
  if (list.length === 0) walk.issues.push(issue("empty", path, "The group holds no node."));
  const nodes: unknown[] = list;
  for (const [index, node] of nodes.entries()) {
    walk.pending.push({ node, path: [...path, index], depth });
  }
}

function checkNode(walk: Walk, { node, path, depth }: Frame): void {
  if (!isRecord(node)) {
    walk.issues.push(issue("not-an-object", path, "A node of the filter is an object."));
    return;
  }
  if (depth > walk.compiled.limits.maxDepth) {
    walk.issues.push(issue("too-deep", path, "The filter is nested deeper than allowed."));
    return;
  }
  const members = membersOf(node);
  if (members.length === 0) walk.issues.push(issue("empty", path, "The node holds no member."));
  for (const [name, value] of members) {
    const place = [...path, name];
    if (name === "and" || name === "or") checkGroup(walk, value, place, depth + 1);
    else if (name === "not") walk.pending.push({ node: value, path: place, depth: depth + 1 });
    else {
      const field = walk.compiled.fields.get(name);
      if (field === undefined) {
        walk.issues.push(issue("unknown-field", place, "The definition has no such field."));
      } else checkCondition(walk, field, value, place);
    }
  }
}

/** The issues of a filter. The work is in proportion to what is looked at, and no deeper. */
export function checkWhere(compiled: Compiled, where: unknown): QueryIssue[] {
  const walk: Walk = {
    compiled,
    issues: [],
    pending: [{ node: where, path: ["where"], depth: 0 }],
    conditions: 0,
  };
  for (let frame = walk.pending.pop(); frame !== undefined; frame = walk.pending.pop()) {
    checkNode(walk, frame);
  }
  if (walk.conditions > compiled.limits.maxConditions) {
    const why = "The filter holds more operators than the definition allows.";
    walk.issues.push(issue("too-many-conditions", ["where"], why));
  }
  return walk.issues;
}
