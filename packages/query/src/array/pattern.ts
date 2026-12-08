type Piece = { any: true } | { one: true } | { is: string };

function pieces(pattern: string): Piece[] {
  const out: Piece[] = [];
  let escaped = false;
  for (const character of pattern) {
    if (escaped) {
      out.push({ is: character });
      escaped = false;
    } else if (character === "\\") escaped = true;
    else if (character === "%") out.push({ any: true });
    else if (character === "_") out.push({ one: true });
    else out.push({ is: character });
  }
  // Validation refuses a pattern that ends so. One that reaches this far stands for itself.
  if (escaped) out.push({ is: "\\" });
  return out;
}

function fits(piece: Piece | undefined, character: string | undefined): boolean {
  if (piece === undefined || character === undefined || "any" in piece) return false;
  return "one" in piece || piece.is === character;
}

/**
 * A matcher for a pattern of `like`: `%` any run, `_` one character, `\` the next character
 * itself. It walks the value once and goes back to the last `%` alone, so the work is at most
 * the pattern's length times the value's, whatever the pattern.
 */
export function likeMatcher(pattern: string): (value: string) => boolean {
  const parts = pieces(pattern);
  return (value) => {
    const characters = Array.from(value);
    let [at, part, star, resume] = [0, 0, -1, 0];
    while (at < characters.length) {
      const piece = parts.at(part);
      if (fits(piece, characters.at(at))) {
        at += 1;
        part += 1;
      } else if (piece !== undefined && "any" in piece) {
        star = part;
        resume = at;
        part += 1;
      } else if (star >= 0) {
        resume += 1;
        at = resume;
        part = star + 1;
      } else return false;
    }
    return parts.slice(part).every((piece) => "any" in piece);
  };
}
