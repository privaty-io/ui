// Text as matching sees it: typeahead, filtering and comparing what was typed with a label all
// ignore case and diacritics.

const marks = /\p{M}/gu;

/** `text` without case and without diacritics. */
export function fold(text: string): string {
  return text.normalize("NFD").replaceAll(marks, "").toLowerCase();
}

export interface Folded {
  text: string;
  /**
   * For each character of `text`, where in the original the character it came from starts,
   * and one entry more for the end of the original.
   */
  from: number[];
}

/** The folded text, with the way back to the original for marking what was found in it. */
export function foldMapped(original: string): Folded {
  let text = "";
  const from: number[] = [];
  let at = 0;
  for (const character of original) {
    const plain = fold(character);
    for (let index = 0; index < plain.length; index++) from.push(at);
    text += plain;
    at += character.length;
  }
  from.push(original.length);
  return { text, from };
}
