import type { AnyWhereInput } from "./query.js";
import { membersOf } from "./values.js";

type Group = "and" | "or";

// The nodes of an entry that is nothing but a list of the same kind, or the entry itself.
function spliced(node: AnyWhereInput, group: Group): readonly AnyWhereInput[] {
  const list = node[group];
  return list !== undefined && membersOf(node).length === 1 ? list : [node];
}

function combine(nodes: (AnyWhereInput | undefined)[], group: Group): AnyWhereInput | undefined {
  const entries = nodes
    .filter((node) => node !== undefined)
    .flatMap((node) => spliced(node, group));
  const [first] = entries;
  return entries.length > 1 ? { [group]: entries } : first;
}

/**
 * A filter in which every fragment holds. `undefined` entries are dropped, one entry comes back
 * as it is, and an entry that is only an `and` list is spliced in, so that combining again and
 * again adds no depth.
 */
export function allOf(...nodes: (AnyWhereInput | undefined)[]): AnyWhereInput | undefined {
  return combine(nodes, "and");
}

/** A filter in which at least one fragment holds. As `allOf`, with `or`. */
export function anyOf(...nodes: (AnyWhereInput | undefined)[]): AnyWhereInput | undefined {
  return combine(nodes, "or");
}
