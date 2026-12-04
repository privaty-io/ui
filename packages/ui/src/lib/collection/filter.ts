import type { Collection, CollectionItem, CollectionSection } from "./options.js";
import { fold, foldMapped } from "./text.js";
import type { OptionItem, OptionValue } from "./types.js";

// Narrowing a collection by a query, and finding what of a label the query matched.

/** How a query narrows a list. `false`: not at all here, because the options come per query. */
export type OptionFilter<O> = ((option: O, query: string) => boolean) | false;

function wordsOf(query: string): string[] {
  return fold(query).split(/\s+/u).filter(Boolean);
}

/**
 * The built-in filter: every word of the query occurs somewhere in the option's label or
 * keywords. "new york" finds "York, New".
 */
export function matchesQuery(option: OptionItem<OptionValue>, query: string): boolean {
  const text = [option.label, ...(option.keywords ?? [])].map((part) => fold(part)).join("\n");
  return wordsOf(query).every((word) => text.includes(word));
}

/**
 * The collection with only what the query keeps, in the same order. Items are counted anew,
 * and a group left with nothing is gone. An empty query keeps everything.
 */
export function narrow<V extends OptionValue, O extends OptionItem<OptionValue>>(
  collection: Collection<V, O>,
  query: string,
  filter?: OptionFilter<O>,
): Collection<V, O> {
  if (filter === false || query.trim() === "") return collection;
  const keep = filter ?? matchesQuery;
  const items: CollectionItem<V, O>[] = [];
  const sections: CollectionSection<V, O>[] = [];
  for (const section of collection.sections) {
    const kept: CollectionItem<V, O>[] = [];
    for (const item of section.items) {
      if (!keep(item.option, query)) continue;
      const counted = { ...item, index: items.length };
      items.push(counted);
      kept.push(counted);
    }
    if (kept.length > 0) sections.push({ ...section, index: sections.length, items: kept });
  }
  return { items, sections };
}

export interface LabelPiece {
  text: string;
  /** Whether the query matched it. */
  match: boolean;
}

// Where in the label the words of the query were found, in order, with what overlaps or
// touches joined into one.
function matchedRanges(label: string, query: string): [number, number][] {
  const { text, from } = foldMapped(label);
  const found: [number, number][] = [];
  for (const word of wordsOf(query)) {
    for (let at = text.indexOf(word); at !== -1; at = text.indexOf(word, at + 1)) {
      found.push([from[at] ?? 0, from[at + word.length] ?? label.length]);
    }
  }
  const joined: [number, number][] = [];
  for (const [start, end] of found.toSorted((a, b) => a[0] - b[0])) {
    const last = joined.at(-1);
    if (last && start <= last[1]) last[1] = Math.max(last[1], end);
    else joined.push([start, end]);
  }
  return joined;
}

/** A label in pieces, for marking the parts of it that the words of a query matched. */
export function labelPieces(label: string, query: string): LabelPiece[] {
  const pieces: LabelPiece[] = [];
  let done = 0;
  for (const [start, end] of matchedRanges(label, query)) {
    if (start > done) pieces.push({ text: label.slice(done, start), match: false });
    pieces.push({ text: label.slice(start, end), match: true });
    done = end;
  }
  if (done < label.length || pieces.length === 0) {
    pieces.push({ text: label.slice(done), match: false });
  }
  return pieces;
}
