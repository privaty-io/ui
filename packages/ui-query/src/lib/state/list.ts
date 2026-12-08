import { serializeQuery, type AnyWhereInput, type Condition } from "@privaty/query";

// The filter of a state is a list of entries that all hold: the top-level `and` list of
// `where`. What is here takes a filter apart into that list and puts one together again.

function members(node: AnyWhereInput): string[] {
  return Object.entries(node).flatMap(([name, value]) => (value === undefined ? [] : [name]));
}

/** Whether a node is an `and` list and nothing else. */
export function isBareAnd(node: AnyWhereInput): boolean {
  return Array.isArray(node.and) && members(node).length === 1;
}

/** The entries of a filter. A filter that is one node is a list of one. */
export function listOf(where: AnyWhereInput | undefined): readonly AnyWhereInput[] {
  if (where === undefined) return [];
  const { and } = where;
  return and !== undefined && isBareAnd(where) ? and : [where];
}

/**
 * The filter of a list of entries. The state builds it itself: the engine's `allOf` splices an
 * entry that is an `and` list into its result, and that entry would not be found again.
 */
export function whereOf(nodes: readonly AnyWhereInput[]): AnyWhereInput | undefined {
  const [first] = nodes;
  if (first === undefined) return undefined;
  // One entry is written as itself, unless it would then be read as the list.
  return nodes.length === 1 && !isBareAnd(first) ? first : { and: nodes };
}

/** The canonical text of one node. Two nodes are equal when their texts are. */
export function textOf(node: AnyWhereInput): string {
  return serializeQuery({ where: node });
}

/** The node of one condition. */
export function nodeOf({ field, operator, value }: Condition): AnyWhereInput {
  return { [field]: { [operator]: value } };
}
