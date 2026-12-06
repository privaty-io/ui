const marker = "/remote=";

// FNV-1a over the text, as a short word.
function hash(text: string): string {
  let sum = 0x81_1c_9d_c5;
  for (const character of text) {
    sum = Math.imul(sum ^ (character.codePointAt(0) ?? 0), 0x01_00_01_93);
  }
  return (sum >>> 0).toString(36);
}

/**
 * The id of the form's element, made of the action of a remote form: the one thing that tells
 * a remote form from another, and a keyed instance from its siblings. A server and a browser
 * spell the action differently, and mean the same once it is decoded.
 */
export function idOfAction(action: string): string {
  const at = action.lastIndexOf(marker);
  const written =
    at === -1
      ? action
      : (action
          .slice(at + marker.length)
          .split("&")
          .at(0) ?? "");
  let name = written;
  try {
    name = decodeURIComponent(written);
  } catch {
    // Not encoded after all: the text as it stands tells the forms apart as well.
  }
  return `ui-form-${hash(name)}`;
}
